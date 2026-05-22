import numpy as np
from sklearn.cluster import KMeans
import joblib
import os


class BehaviorClusterer:
    """KMeans clustering to group API clients by behavior."""

    LABELS = {
        0: "normal_user",
        1: "power_user",
        2: "bot_like",
        3: "scraper",
        4: "attacker",
    }
    RISK_MAP = {0: 0.1, 1: 0.2, 2: 0.6, 3: 0.7, 4: 0.9}

    def __init__(self, n_clusters=5):
        self.model = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
        self.is_trained = False
        self.model_path = os.path.join(os.path.dirname(__file__), "kmeans_model.pkl")
        self._load_model()

    def _load_model(self):
        if os.path.exists(self.model_path):
            try:
                self.model = joblib.load(self.model_path)
                self.is_trained = True
                print("[OK] KMeans model loaded")
            except Exception:
                self._train_on_synthetic()
        else:
            self._train_on_synthetic()

    def _train_on_synthetic(self):
        np.random.seed(42)
        n = 200

        def cluster(rpm, total, eps, conc, interval, var, win, err, ua, sus):
            return np.column_stack([
                np.random.uniform(*rpm, n), np.random.uniform(*total, n),
                np.random.uniform(*eps, n), np.random.uniform(*conc, n),
                np.random.uniform(*interval, n), np.random.uniform(*var, n),
                np.random.uniform(*win, n), np.random.uniform(*err, n),
                np.random.uniform(*ua, n) if isinstance(ua, tuple) else np.full(n, ua),
                np.full(n, sus),
            ])

        data = np.vstack([
            cluster((1,20),(1,50),(3,15),(0.1,0.4),(1000,10000),(500,5000),(1,20),(0,0.05),(1,3),0),
            cluster((20,60),(50,200),(5,25),(0.2,0.5),(500,3000),(200,2000),(20,60),(0,0.08),(1,5),0),
            cluster((40,120),(100,500),(1,5),(0.6,1.0),(200,800),(0,50),(40,120),(0.1,0.5),1,1),
            cluster((60,200),(200,800),(30,100),(0.01,0.1),(100,500),(0,30),(60,200),(0,0.02),1,1),
            cluster((150,500),(500,2000),(1,3),(0.8,1.0),(50,200),(0,20),(150,500),(0.5,1.0),1,1),
        ])

        self.model.fit(data)
        self.is_trained = True
        joblib.dump(self.model, self.model_path)
        print("[OK] KMeans trained on synthetic data")

    def predict_cluster(self, features: list) -> tuple:
        if not self.is_trained:
            self._train_on_synthetic()
        arr = np.array(features).reshape(1, -1)
        cluster = int(self.model.predict(arr)[0])
        return cluster, self.LABELS.get(cluster, "unknown")

    def get_cluster_risk(self, cluster_id: int) -> float:
        return self.RISK_MAP.get(cluster_id, 0.5)


# Singleton
behavior_clusterer = BehaviorClusterer()
