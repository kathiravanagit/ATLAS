"""Ranker training and the no-model baselines reported beside it."""
import json

import joblib
import numpy as np
import pandas as pd

import train_ranker as tr
from ml_engine import RANKER_FEATURES


def _toy():
    rows, y, cases = [], [], []
    for case in range(12):
        for cand in range(3):
            rows.append([float(cand)] + [0.0] * (len(RANKER_FEATURES) - 1))
            y.append(int(cand == 0))
            cases.append(f"C{case}")
    return pd.DataFrame(rows, columns=RANKER_FEATURES), np.array(y), np.array(cases)


def test_main_writes_model_and_metadata(tmp_path, monkeypatch):
    X, y, cases = _toy()
    monkeypatch.setattr(tr, "build_ranker_rows", lambda *a, **k: (X, y, 12, cases))
    monkeypatch.setattr(tr.pd, "read_csv", lambda *a, **k: pd.DataFrame())
    monkeypatch.setattr(tr, "RANKER_PATH", str(tmp_path / "ranker.pkl"))
    monkeypatch.setattr(tr, "RANKER_META", str(tmp_path / "meta.json"))
    tr.main()
    assert joblib.load(tmp_path / "ranker.pkl").n_features_in_ == len(RANKER_FEATURES)
    assert json.loads((tmp_path / "meta.json").read_text())["features"] == RANKER_FEATURES


def test_shuffled_ties_do_not_favour_the_true_atm():
    _, y, cases = _toy()
    flat = np.zeros(len(y))
    assert (tr._truth_ranks(flat, y, cases) == 1).all()  # listed first, so it wins every tie
    assert (tr._truth_ranks(flat, y, cases, order_seed=0) > 1).any()


def test_shipped_report_carries_the_nearest_atm_baseline():
    with open(tr.os.path.join(tr.BASE_DIR, "model", "ranker_report.json")) as handle:
        report = json.load(handle)
    nearest = report["baselines"]["nearest_to_victim"]
    assert 0 < nearest["hit_rate"]["top_1"] < report["hit_rate"]["top_1"]
