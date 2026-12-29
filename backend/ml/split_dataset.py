"""Create or check the seeded 80/20 train/test split.

    python -m ml.split_dataset --source <folder with the four class folders>
    python -m ml.split_dataset --check
"""

import argparse
import shutil
from pathlib import Path

from sklearn.model_selection import train_test_split

from ml.config import CLASS_NAMES, SEED, TEST_DIR, TEST_FRACTION, TRAIN_DIR
from ml.data import IMAGE_SUFFIXES


def split_names(names: list[str]) -> tuple[list[str], list[str]]:
    """Split one class. Names are sorted first, so the result never depends on the disk order."""
    train, test = train_test_split(sorted(names), test_size=TEST_FRACTION, random_state=SEED)
    return sorted(train), sorted(test)


def image_names(folder: Path) -> list[str]:
    if not folder.is_dir():
        raise FileNotFoundError(f"Missing class folder: {folder}")
    return sorted(p.name for p in folder.iterdir() if p.suffix.lower() in IMAGE_SUFFIXES)


def create_split(source: Path, train_dir: Path, test_dir: Path) -> None:
    for folder in (train_dir, test_dir):
        if folder.exists():
            raise FileExistsError(f"{folder} already exists. Move it away before splitting again.")
    for name in CLASS_NAMES:
        train, test = split_names(image_names(source / name))
        for files, root in ((train, train_dir), (test, test_dir)):
            (root / name).mkdir(parents=True)
            for file in files:
                shutil.copy2(source / name / file, root / name / file)
        print(f"{name}: {len(train)} training, {len(test)} testing")


def check_split(train_dir: Path, test_dir: Path) -> bool:
    """True when the folders on disk are exactly what the seed produces."""
    matches = True
    for name in CLASS_NAMES:
        train, test = image_names(train_dir / name), image_names(test_dir / name)
        same = split_names(train + test) == (train, test)
        matches = matches and same
        print(f"{name}: {len(train)} training, {len(test)} testing, matches seed: {same}")
    return matches


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--source", type=Path)
    action.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if args.check:
        raise SystemExit(0 if check_split(TRAIN_DIR, TEST_DIR) else 1)
    create_split(args.source, TRAIN_DIR, TEST_DIR)


if __name__ == "__main__":
    main()
