"""Convert the supplied Mazda SKP without rebuilding the car.

Install openskp==1.8.0 in a Python environment, then run:
    python convert-mazda-sketchup.py "path/to/Mazda+3.skp" "path/to/mazda3-sketchup.glb"
"""

import argparse
from collections import defaultdict
from copy import deepcopy
import hashlib
import json
from pathlib import Path
import re
import struct
from tempfile import TemporaryDirectory

import numpy as np
from openskp import SkpFile
from openskp.export import glb


COMPONENTS = {
    "Component_2815656": ("Hood_skin", "Body", (0, .86, -.73)),
    "Component_2818126": ("Front_fender_R", "Body", (1.05, .22, -.48)),
    "Component_2820666": ("Front_bumper", "Body", (0, .08, -1.15)),
    "Component_2829033": ("Front_fender_L", "Body", (-1.05, .22, -.48)),
    "Component_2831425": ("Front_door_R", "Body", (1.43, .20, -.20)),
    "Component_2838070": ("Rear_door_R", "Body", (1.52, .20, .31)),
    "Component_2845117": ("Front_door_L", "Body", (-1.43, .20, -.20)),
    "Component_2851747": ("Rear_door_L", "Body", (-1.52, .20, .31)),
    "SedanRoofG#1": ("Roof_panel", "Body", (0, 1.25, 0)),
    "SedanTrunkG#1": ("Trunk_lid", "Body", (0, .75, .9)),
    "Sedan_bckBum#1": ("Rear_bumper", "Body", (0, .14, 1.1)),
    "InteriorG": ("Original_cabin", "Cabin", (0, .87, .08)),
    "UnderCarriag#1": ("Original_underbody", "Chassis_Suspension", (0, -.66, 0)),
    "UC_Rear_G": ("Rear_underbody", "Chassis_Suspension", (0, -.49, .49)),
    "UC_HB_G1": ("Rear_underbody_cover", "Chassis_Suspension", (0, -.52, .62)),
    "Exhaust_S_G": ("Exhaust", "Chassis_Suspension", (0, -.54, .52)),
    "FuelTankG": ("Fuel_tank", "Chassis_Suspension", (0, -.48, .42)),
}
WHEEL_COMPONENTS = {"RimsG#1", "FrntTiresG#1", "backTiresG#1"}


def read_container(data):
    magic, version, total, json_size, json_tag = struct.unpack_from("<4sIII4s", data)
    if (magic, version, total, json_tag) != (b"glTF", 2, len(data), b"JSON"):
        raise ValueError("Expected a complete GLB 2.0 file")
    offset = 20 + json_size
    return json.loads(data[20:offset]), bytearray(data[offset + 8 :])


def write_container(doc, binary):
    doc["buffers"][0]["byteLength"] = len(binary)
    payload = json.dumps(doc, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    payload += b" " * (-len(payload) % 4)
    binary += b"\0" * (-len(binary) % 4)
    return (
        struct.pack("<4sIII4s", b"glTF", 2, 28 + len(payload) + len(binary), len(payload), b"JSON")
        + payload
        + struct.pack("<I4s", len(binary), b"BIN\0")
        + binary
    )


def source_components(doc):
    groups = defaultdict(list)
    for node in doc["nodes"]:
        name = node.get("name", "")
        match = re.search(r"__Mazda_3_sedan__2014_Mazda_3(?:__(.*?))?_Layer0", name)
        if match:
            groups[match.group(1) or "Body_badges"].extend(doc["meshes"][node["mesh"]]["primitives"])
    if not COMPONENTS.keys() <= groups.keys() or not WHEEL_COMPONENTS <= groups.keys():
        raise ValueError("This converter expects the component layout in Mazda+3.skp")
    return groups


def describe_component(name, center):
    if name in COMPONENTS:
        return COMPONENTS[name]
    key = name.lower()
    side = np.sign(center[0]) if abs(center[0]) > .2 else 0
    end = np.sign(center[2]) if abs(center[2]) > .5 else 0
    if any(word in key for word in ("light", "glass", "wind", "trim", "wiper", "logo", "grill", "lamp", "ref", "chrome")):
        return name, "Glass_Lights", (side*.67, .60, end*.84)
    return name, "Body", (side*.75, .42, end*.57)


def normalize_model(doc, binary):
    groups = source_components(doc)
    accessors = doc["accessors"]
    views = doc["bufferViews"]
    positions = {prim["attributes"]["POSITION"] for group in groups.values() for prim in group}
    normals = {prim["attributes"]["NORMAL"] for group in groups.values() for prim in group}
    low = np.min([accessors[i]["min"] for i in positions], axis=0)
    high = np.max([accessors[i]["max"] for i in positions], axis=0)
    origin = (low + high) / 2
    origin[1] = low[1]
    if not 4000 < high[0] - low[0] < 5000:
        raise ValueError("Unexpected Mazda bounds in the OpenSKP millimeter output")

    def data_for(index, dtype, width):
        accessor = accessors[index]
        view = views[accessor["bufferView"]]
        offset = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
        item_size = np.dtype(dtype).itemsize
        stride = view.get("byteStride", width * item_size)
        return np.ndarray((accessor["count"], width), dtype=dtype, buffer=binary, offset=offset, strides=(stride, item_size))

    for index in positions:
        values = data_for(index, "<f4", 3)
        centered = (values.copy() - origin) * .001
        values[:] = centered[:, [2, 1, 0]] * [-1, 1, 1]
        accessors[index]["min"] = values.min(axis=0).tolist()
        accessors[index]["max"] = values.max(axis=0).tolist()
    for index in normals:
        values = data_for(index, "<f4", 3)
        values[:] = values[:, [2, 1, 0]] * [-1, 1, 1]
        # Some exports include bounds for normals; those are now in a new basis.
        accessors[index].pop("min", None)
        accessors[index].pop("max", None)
    del values

    def register_array(values, component_type, dimensions, target):
        binary.extend(b"\0" * (-len(binary) % 4))
        payload = values.tobytes()
        views.append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(payload), "target": target})
        binary.extend(payload)
        accessors.append({
            "bufferView": len(views) - 1, "componentType": component_type,
            "count": len(values), "type": dimensions,
            "min": np.atleast_1d(values.min(axis=0)).tolist(),
            "max": np.atleast_1d(values.max(axis=0)).tolist(),
        })
        return len(accessors) - 1

    def split_quadrants(primitives, split_z=0, force_front=False):
        parts = defaultdict(list)
        for prim in primitives:
            coord = data_for(prim["attributes"]["POSITION"], "<f4", 3)
            dtype = {5121: "<u1", 5123: "<u2", 5125: "<u4"}[accessors[prim["indices"]]["componentType"]]
            triangles = data_for(prim["indices"], dtype, 1).reshape(-1, 3).copy()
            centers = coord[triangles].mean(axis=1)
            del coord
            for front in [True, False]:
                for left in [True, False]:
                    subset = triangles[(((centers[:, 2] < split_z) | force_front) == front) & ((centers[:, 0] < 0) == left)]
                    if not subset.size:
                        continue
                    vertices, order = np.unique(subset.reshape(-1), return_inverse=True)
                    attributes = {}
                    for semantic, index in prim["attributes"].items():
                        components = {"VEC2": 2, "VEC3": 3}[accessors[index]["type"]]
                        values = data_for(index, "<f4", components)[vertices]
                        attributes[semantic] = register_array(values, 5126, f"VEC{components}", 34962)
                    parts[(front, left)].append({
                        **prim, "attributes": attributes,
                        "indices": register_array(order.astype("<u4"), 5125, "SCALAR", 34963),
                    })
        return parts

    doc["nodes"], doc["meshes"] = [], []

    def append_part(name, category, offset, original, primitives):
        index = len(doc["nodes"])
        doc["meshes"].append({"name": name, "primitives": primitives})
        doc["nodes"].append({"name": name, "mesh": index, "extras": {
            "part": True, "category": category, "explode": [float(x) for x in offset], "sketchUpComponent": original,
        }})

    for key, primitives in groups.items():
        moving_glass = {"windowsG#1": "glass", "ChromeTrimG1#1": "belt_trim",
                        "SideMirrorG#1": "mirror", "SideMirrorsG": "mirror_glass"}
        if key in moving_glass:
            for (front, left), parts in split_quadrants(primitives, .25, "Mirror" in key).items():
                name = f"Door_{moving_glass[key]}_{'front' if front else 'rear'}_{'L' if left else 'R'}"
                append_part(name, "Glass_Lights", (-1.43 if left else 1.43,.30,-.20 if front else .31), key, parts)
            continue
        if key in WHEEL_COMPONENTS:
            prefix = "Rim" if key == "RimsG#1" else "Tire"
            for (front, left), parts in split_quadrants(primitives).items():
                name = f"{prefix}_{'front' if front else 'rear'}_{'L' if left else 'R'}"
                width = 1.48 if prefix == "Rim" else 1.25
                append_part(name, "Wheels_Brakes", (-width if left else width, -.06, -.27 if front else .27), key, parts)
            continue
        bounds = [accessors[prim["attributes"]["POSITION"]] for prim in primitives]
        center = (np.min([a["min"] for a in bounds], axis=0) + np.max([a["max"] for a in bounds], axis=0)) / 2
        name, category, offset = describe_component(key, center)
        append_part(name, category, offset, key, primitives)

    for material in doc["materials"]:
        pbr = material.get("pbrMetallicRoughness", {})
        if pbr.get("baseColorFactor", [1, 1, 1, 1])[3] < .999:
            material["alphaMode"] = "BLEND"
    root_nodes = list(range(len(doc["nodes"])))
    doc["scenes"] = [{"name": "Mazda3 SketchUp source", "nodes": root_nodes}]
    doc["scene"] = 0
    return (high - low) / 1000


def compact_materials(doc, binary):
    """Remove unused source resources and deduplicate identical embedded images."""
    primitives = [p for mesh in doc["meshes"] for p in mesh["primitives"]]
    used = sorted({p["material"] for p in primitives if "material" in p})
    mapping = {old:new for new,old in enumerate(used)}
    doc["materials"] = [doc["materials"][i] for i in used]
    for p in primitives:
        if "material" in p: p["material"] = mapping[p["material"]]
    references = []
    def visit(value):
        if not isinstance(value, dict): return
        for key, item in value.items():
            if key.lower().endswith("texture") and isinstance(item, dict) and "index" in item:
                references.append(item)
            else: visit(item)
    for material in doc["materials"]: visit(material)
    used = sorted({ref["index"] for ref in references})
    mapping = {old:new for new,old in enumerate(used)}
    doc["textures"] = [doc.get("textures", [])[i] for i in used]
    for ref in references: ref["index"] = mapping[ref["index"]]
    images, hashes = [], {}
    for texture in doc["textures"]:
        image = doc["images"][texture["source"]]
        view = doc["bufferViews"][image["bufferView"]]
        start = view.get("byteOffset", 0)
        digest = hashlib.sha256(binary[start:start+view["byteLength"]]).hexdigest()
        if digest not in hashes:
            hashes[digest] = len(images)
            images.append(image)
        texture["source"] = hashes[digest]
    doc["images"] = images


def keep_referenced_geometry(doc, binary):
    """Discard buffer ranges for the excluded background and unsplit wheel sets."""
    primitives = [p for mesh in doc["meshes"] for p in mesh["primitives"]]
    used_accessors = sorted({index for p in primitives for index in [p["indices"], *p["attributes"].values()]})
    accessor_map = {old: new for new, old in enumerate(used_accessors)}
    doc["accessors"] = [doc["accessors"][i] for i in used_accessors]
    for p in primitives:
        p["indices"] = accessor_map[p["indices"]]
        p["attributes"] = {name: accessor_map[i] for name, i in p["attributes"].items()}

    owners = [*doc["accessors"], *doc.get("images", [])]
    old_views = doc["bufferViews"]
    doc["bufferViews"] = []
    output = bytearray()
    view_map = {}
    for owner in owners:
        old = owner.get("bufferView")
        if old is None:
            continue
        if old not in view_map:
            view = old_views[old]
            start = view.get("byteOffset", 0)
            output.extend(b"\0" * (-len(output) % 4))
            view_map[old] = len(doc["bufferViews"])
            doc["bufferViews"].append({**view, "byteOffset": len(output)})
            output.extend(binary[start : start + view["byteLength"]])
        owner["bufferView"] = view_map[old]
    return output


def merge_parts(doc, binary, donor_file, metadata=None):
    """Merge a baked GLB, preserving embedded textures and node transforms."""
    donor, donor_binary = read_container(donor_file.read_bytes())
    donor_parts = [(node, (metadata or {}).get(node.get("name"), node.get("extras", {})))
                   for node in donor["nodes"] if "mesh" in node]
    donor_parts = [(node, extras) for node, extras in donor_parts if extras.get("part")]
    primitives = [
        p for node, _ in donor_parts for p in donor["meshes"][node["mesh"]]["primitives"]
    ]
    used_materials = sorted({p["material"] for p in primitives if "material" in p})
    buffer_offset = len(binary)
    binary.extend(donor_binary)
    doc["extensionsUsed"] = sorted(set(doc.get("extensionsUsed", [])) | set(donor.get("extensionsUsed", [])))
    copied = defaultdict(dict)

    def copy_index(field, index):
        if index in copied[field]:
            return copied[field][index]
        value = deepcopy(donor[field][index])
        if field == "accessors":
            value["bufferView"] = copy_index("bufferViews", value["bufferView"])
        elif field == "bufferViews":
            value["byteOffset"] = value.get("byteOffset", 0) + buffer_offset
        elif field == "textures":
            value["source"] = copy_index("images", value["source"])
            if "sampler" in value:
                value["sampler"] = copy_index("samplers", value["sampler"])
        elif field == "images":
            value["bufferView"] = copy_index("bufferViews", value["bufferView"])
        elif field == "materials":
            def map_textures(properties):
                for key, item in properties.items():
                    if not isinstance(item, dict):
                        continue
                    if key.lower().endswith("texture") and "index" in item:
                        item["index"] = copy_index("textures", item["index"])
                    else:
                        map_textures(item)
            map_textures(value)
        collection = doc.setdefault(field, [])
        destination = len(collection)
        collection.append(value)
        copied[field][index] = destination
        return destination

    for material in used_materials:
        copy_index("materials", material)

    for node, extras in donor_parts:
        mesh = deepcopy(donor["meshes"][node["mesh"]])
        for p in mesh["primitives"]:
            p["attributes"] = {name: copy_index("accessors", i) for name, i in p["attributes"].items()}
            p["indices"] = copy_index("accessors", p["indices"])
            if "material" in p:
                p["material"] = copy_index("materials", p["material"])
        mesh_index = len(doc["meshes"])
        doc["meshes"].append(mesh)
        doc["scenes"][0]["nodes"].append(len(doc["nodes"]))
        doc["nodes"].append({**node, "mesh": mesh_index, "extras": extras})


def add_reference_mechanics(doc, binary, donor_file):
    from mazda_chassis import prepare_chassis
    with TemporaryDirectory() as temp:
        prepared = Path(temp) / "chassis.glb"
        metadata, counts = prepare_chassis(donor_file, prepared)
        merge_parts(doc, binary, prepared, metadata)
    doc["asset"]["extras"]["mechanicsSource"] = donor_file.name
    return counts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--mechanics", type=Path, help="User supplied traditional_car_chassis.glb")
    parser.add_argument("--cabin", type=Path, help="Detailed replacement cabin GLB")
    args = parser.parse_args()
    with TemporaryDirectory() as temp:
        raw = Path(temp) / "source.glb"
        source = SkpFile.open(str(args.source))
        source.parse()
        glb.export(source, str(raw))
        doc, binary = read_container(raw.read_bytes())
    size = normalize_model(doc, binary)
    doc["asset"]["extras"] = {
        "sourceFile": "Mazda+3.skp", "sourceSHA256": hashlib.sha256(args.source.read_bytes()).hexdigest(),
        "sourceComponent": "2014 Mazda 3", "lengthM": float(size[0]),
    }
    counts = add_reference_mechanics(doc, binary, args.mechanics) if args.mechanics else {}
    replaced = {"Original_cabin"} if args.cabin else set()
    if args.mechanics:
        replaced.update({"Original_underbody", "Rear_underbody", "Rear_underbody_cover", "Exhaust", "Fuel_tank"})
    if replaced:
        removed = {i for i,n in enumerate(doc["nodes"]) if n["name"] in replaced}
        doc["scenes"][0]["nodes"] = [i for i in doc["scenes"][0]["nodes"] if i not in removed]
        # Keep node indices stable, but delete obsolete geometry instead of shipping hidden duplicates.
        for i in removed:
            doc["nodes"][i] = {"name": "Replaced_source_component"}
        used = sorted({n["mesh"] for n in doc["nodes"] if "mesh" in n})
        mesh_map = {old:new for new,old in enumerate(used)}
        doc["meshes"] = [doc["meshes"][i] for i in used]
        for n in doc["nodes"]:
            if "mesh" in n: n["mesh"] = mesh_map[n["mesh"]]
    if args.cabin:
        merge_parts(doc, binary, args.cabin)
        doc["asset"]["extras"]["cabinSource"] = "Custom cabin with Mint CC0 seats and steering wheel"
    from mazda_motion import annotate_motion, fit_door_linings
    if args.cabin:
        fit_door_linings(doc, binary)
    annotate_motion(doc)
    compact_materials(doc, binary)
    args.output.write_bytes(write_container(doc, keep_referenced_geometry(doc, binary)))
    print(f"Reference mechanical parts: {counts}; vehicle dimensions (L/H/W): {size.round(3)} m")


if __name__ == "__main__":
    main()
