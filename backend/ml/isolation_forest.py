import numpy as np
from sklearn.ensemble import IsolationForest
import joblib
import os


class AnomalyDetector:
    """Isolation Forest anomaly detector for API traffic patterns."""

    def __init__(self):
        self.model = IsolationForest(
            n_estimators=200,
            contamination=0.1,
            max_samples="auto",
            random_state=42,
            n_jobs=-1,
        )
        self.is_trained = False
        self.model_path = os.path.join(os.path.dirname(__file__), "isolation_forest.pkl")
        self._load_model()

    def _load_model(self):
        if os.path.exists(self.model_path):
            try:
                self.model = joblib.load(self.model_path)
                self.is_trained = True
                print("[OK] Isolation Forest model loaded")
            except Exception:
                self._train_on_synthetic()
        else:
            self._train_on_synthetic()

    def _train_on_synthetic(self):
        np.random.seed(42)
        n = 1000

        normal = np.column_stack([
            np.random.uniform(1, 60, n),
            np.random.uniform(1, 100, n),
            np.random.uniform(1, 20, n),
            np.random.uniform(0.05, 0.5, n),
            np.random.uniform(500, 5000, n),
            np.random.uniform(100, 2000, n),
            np.random.uniform(1, 60, n),
            np.random.uniform(0, 0.1, n),
            np.random.uniform(1, 5, n),
            np.zeros(n),
        ])

        a = 100
        brute = np.column_stack([
            np.random.uniform(100, 500, a),
            np.random.uniform(200, 1000, a),
            np.ones(a),
            np.ones(a),
            np.random.uniform(50, 200, a),
            np.random.uniform(0, 30, a),
            np.random.uniform(100, 500, a),
            np.random.uniform(0.5, 1.0, a),
            np.ones(a),
            np.ones(a),
        ])

        scraping = np.column_stack([
            np.random.uniform(50, 200, a),
            np.random.uniform(100, 500, a),
            np.random.uniform(30, 100, a),
            np.random.uniform(0.01, 0.05, a),
            np.random.uniform(200, 500, a),
            np.random.uniform(0, 50, a),
            np.random.uniform(50, 200, a),
            np.random.uniform(0, 0.05, a),
            np.ones(a),
            np.ones(a),
        ])

        data = np.vstack([normal, brute, scraping])
        self.model.fit(data)
        self.is_trained = True
        joblib.dump(self.model, self.model_path)
        print("[OK] Isolation Forest trained on synthetic data")

    def predict(self, features: list) -> tuple:
        if not self.is_trained:
            self._train_on_synthetic()

        arr = np.array(features).reshape(1, -1)
        prediction = self.model.predict(arr)[0]
        raw_score = self.model.score_samples(arr)[0]
        risk_score = max(0, min(1, 0.5 - raw_score))
        return prediction == -1, float(risk_score)

    def retrain(self, data: list) -> bool:
        if len(data) < 50:
            return False
        arr = np.array(data)
        self.model.fit(arr)
        self.is_trained = True
        joblib.dump(self.model, self.model_path)
        return True


# Singleton
anomaly_detector = AnomalyDetector()
