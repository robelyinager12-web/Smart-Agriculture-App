# Approximate general suitability ranges. REVIEW WITH AN AGRONOMIST before presenting as advice.
CROPS = {
    "Teff":         {"am": "ጤፍ",     "temp": (12, 27), "rain": (450, 1200),  "ph": (5.0, 7.5), "elev": (1000, 2800)},
    "Wheat":        {"am": "ስንዴ",    "temp": (10, 24), "rain": (400, 1000),  "ph": (5.5, 7.5), "elev": (1500, 3000)},
    "Barley":       {"am": "ገብስ",    "temp": (8, 22),  "rain": (400, 900),   "ph": (5.5, 8.0), "elev": (2000, 3500)},
    "Maize":        {"am": "በቆሎ",    "temp": (18, 30), "rain": (500, 1200),  "ph": (5.5, 7.5), "elev": (500, 2400)},
    "Sorghum":      {"am": "ማሽላ",    "temp": (22, 35), "rain": (400, 900),   "ph": (5.5, 8.0), "elev": (400, 2000)},
    "Faba bean":    {"am": "ባቄላ",    "temp": (10, 22), "rain": (600, 1200),  "ph": (6.0, 8.0), "elev": (1800, 3000)},
    "Chickpea":     {"am": "ሽምብራ",   "temp": (15, 30), "rain": (400, 800),   "ph": (6.0, 8.5), "elev": (1400, 2400)},
    "Haricot bean": {"am": "ቦሎቄ",    "temp": (16, 28), "rain": (500, 1000),  "ph": (5.5, 7.5), "elev": (1200, 2000)},
    "Tomato":       {"am": "ቲማቲም",   "temp": (18, 29), "rain": (400, 1200),  "ph": (5.8, 7.0), "elev": (0, 2200)},
    "Onion":        {"am": "ሽንኩርት",  "temp": (13, 28), "rain": (350, 900),   "ph": (6.0, 7.5), "elev": (500, 2200)},
    "Potato":       {"am": "ድንች",    "temp": (10, 22), "rain": (500, 1000),  "ph": (4.8, 6.5), "elev": (1800, 3200)},
    "Coffee":       {"am": "ቡና",     "temp": (15, 25), "rain": (1200, 2200), "ph": (5.0, 6.5), "elev": (1400, 2200)},
}

PARAMS = [
    ("temp", "Temperature", "°C"),
    ("rain", "Annual rainfall", "mm"),
    ("ph", "Soil pH", ""),
    ("elev", "Elevation", "m"),
]


def _fit(v: float, lo: float, hi: float) -> float:
    if lo <= v <= hi:
        return 1.0
    d = (lo - v) if v < lo else (v - hi)
    return max(0.0, 1.0 - d / ((hi - lo) * 0.5))


def recommend(temp, rain, ph, elev, top: int = 5) -> dict:
    values = {"temp": temp, "rain": rain, "ph": ph, "elev": elev}
    used = [k for k, _, _ in PARAMS if values[k] is not None]
    results = []
    for name, spec in CROPS.items():
        scores, reasons = [], []
        for key, label, unit in PARAMS:
            v = values[key]
            if v is None:
                continue
            lo, hi = spec[key]
            s = _fit(v, lo, hi)
            scores.append(s)
            ok = "within" if s == 1.0 else "outside"
            reasons.append(f"{label} {v}{unit} is {ok} the usual range ({lo}-{hi}{unit}).")
        results.append({
            "crop": name, "crop_am": spec["am"],
            "fit_percent": round(sum(scores) / len(scores) * 100),
            "reasons": reasons,
        })
    results.sort(key=lambda r: r["fit_percent"], reverse=True)
    return {
        "recommendations": results[:top],
        "inputs_used": used,
        "is_estimate": True,
        "disclaimer": "Estimate from general ranges only. Confirm with your local agriculture office or an expert.",
    }
