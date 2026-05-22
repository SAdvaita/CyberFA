"""
ML analysis service — combines Isolation Forest + KMeans.
"""
from ml.isolation_forest import anomaly_detector
from ml.kmeans_cluster import behavior_clusterer
from ml.feature_extraction import extract_features, classify_attack_type


def analyze_request(ip: str, ip_data: dict) -> dict:
    """Analyze IP request data and return risk assessment."""
    features = extract_features(ip_data)

    # Isolation Forest
    is_anomaly, anomaly_score = anomaly_detector.predict(features)

    # KMeans
    cluster_id, cluster_label = behavior_clusterer.predict_cluster(features)
    cluster_risk = behavior_clusterer.get_cluster_risk(cluster_id)

    # Combine scores (weighted)
    combined_risk = (anomaly_score * 0.6) + (cluster_risk * 0.4)

    # Classify
    attack_type, reason = classify_attack_type(
        features, cluster_label, is_anomaly or combined_risk > 0.5
    )

    return {
        "ip": ip,
        "risk_score": round(combined_risk, 4),
        "is_anomaly": bool(is_anomaly or combined_risk > 0.5),
        "attack_type": attack_type,
        "reason": reason,
        "cluster": cluster_id,
        "cluster_label": cluster_label,
    }


def fallback_analysis(ip_data: dict) -> dict:
    """Rule-based fallback when ML fails."""
    score = 0.0
    reasons = []
    attack = "unknown"
    rpm = ip_data.get("requests_per_minute", 0)
    var = ip_data.get("timing_variance", 1000)
    conc = ip_data.get("endpoint_concentration", 0)

    if rpm > 100:
        score += 0.4
        reasons.append("High request frequency")
        attack = "brute_force"
    if rpm > 200:
        score += 0.3
    if var < 30:
        score += 0.3
        reasons.append("Uniform timing (bot)")
        attack = "bot"
    if conc > 0.9:
        score += 0.2
        reasons.append("Concentrated endpoint access")

    return {
        "risk_score": min(score, 1.0),
        "is_anomaly": score > 0.5,
        "attack_type": attack,
        "reason": "; ".join(reasons) or "Normal",
        "cluster": -1,
        "cluster_label": "unknown",
    }
