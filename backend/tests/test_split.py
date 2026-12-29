from pathlib import Path

import pytest

from ml.config import CLASS_NAMES
from ml.split_dataset import check_split, create_split, split_names


def make_source(root: Path) -> Path:
    for name in CLASS_NAMES:
        (root / name).mkdir(parents=True)
        for number in range(10):
            (root / name / f"{number}.jpg").write_bytes(b"x")
    return root


def test_split_ignores_input_order_and_does_not_overlap() -> None:
    names = [f"{n}.jpg" for n in range(50)]
    train, test = split_names(names)
    assert (train, test) == split_names(names[::-1])
    assert (len(train), len(test)) == (40, 10)
    assert not set(train) & set(test)


def test_created_split_passes_the_check_until_a_file_moves(tmp_path: Path) -> None:
    train, test = tmp_path / "Training", tmp_path / "Testing"
    create_split(make_source(tmp_path / "raw"), train, test)
    assert check_split(train, test)

    moved = next((test / "Glioma").iterdir())
    moved.rename(train / "Glioma" / moved.name)
    assert not check_split(train, test)


def test_existing_split_is_never_overwritten(tmp_path: Path) -> None:
    source = make_source(tmp_path / "raw")
    (tmp_path / "Training").mkdir()
    with pytest.raises(FileExistsError):
        create_split(source, tmp_path / "Training", tmp_path / "Testing")
