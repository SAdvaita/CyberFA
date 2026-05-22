def extract_features(data: dict) -> list:
    """Extract 10-feature vector from request data dict."""
    return [
        float(data.get("requests_per_minute", 0)),
        float(data.get("total_requests", 0)),
        float(data.get("unique_endpoints", 1)),
        float(data.get("endpoint_concentration", 0)),
        float(data.get("avg_time_between_requests", 1000)),
        float(data.get("timing_variance", 500)),
        float(data.get("requests_in_window", 0)),
        float(data.get("error_rate", 0)),
        float(data.get("unique_user_agents", 1)),
        float(data.get("has_suspicious_headers", 0)),
    ]


def classify_attack_type(features: list, cluster_label: str, is_anomaly: bool) -> tuple:
    """Determine attack type from features and clustering."""
    if not is_anomaly:
        return "none", "Normal traffic pattern"

    rpm, _, unique_eps, concentration, _, timing_var, _, error_rate, _, _ = features

    if rpm > 60 and concentration > 0.8 and error_rate > 0.3:
        return "brute_force", f"High frequency ({rpm:.0f} RPM) single endpoint, {error_rate:.0%} errors"

    if unique_eps > 20 and timing_var < 100 and concentration < 0.2:
        return "scraping", f"Systematic crawling across {unique_eps:.0f} endpoints"

    if timing_var < 50 and rpm > 30:
        return "bot", f"Automated behavior: {timing_var:.0f}ms timing variance"

    if rpm > 200:
        return "ddos", f"Extreme volume: {rpm:.0f} requests/min"

    label_map = {"attacker": "brute_force", "scraper": "scraping", "bot_like": "bot"}
    if cluster_label in label_map:
        return label_map[cluster_label], f"{cluster_label} pattern detected by ML clustering"

    return "unknown", "Anomalous pattern detected"
