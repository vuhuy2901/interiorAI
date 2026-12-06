"""Build the complete Mazda GLB from files in this checkout."""

import argparse
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory


def main():
    scripts = Path(__file__).resolve().parent
    ui = scripts.parent
    assets = ui / "assets" / "source"
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ui / "public" / "models" / "mazda3-sketchup.glb")
    args = parser.parse_args()
    output = args.output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)

    with TemporaryDirectory(prefix="mazda-build-") as staging:
        cabin = Path(staging) / "cabin.glb"
        subprocess.run(["node", str(scripts / "generate-mazda-cabin.mjs"), str(cabin)], check=True)
        subprocess.run([
            sys.executable, str(scripts / "convert-mazda-sketchup.py"),
            str(assets / "Mazda+3.skp"), str(output),
            "--mechanics", str(assets / "traditional_car_chassis.glb"),
            "--cabin", str(cabin),
        ], check=True)


if __name__ == "__main__":
    main()
