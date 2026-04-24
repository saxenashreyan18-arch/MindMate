# ================================================================
# MindMate Safety & Risk Detection Service - FastAPI
# ================================================================
# Real-time crisis detection using keywords + ML classifier
# Provides pre-scan and post-scan filtering

import logging
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import re
from datetime import datetime
import os

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="MindMate Safety Service",
    description="Crisis detection and risk classification",
    version="1.0.0"
)

# ================================================================
# Models & Configuration
# ================================================================

class ScanRequest(BaseModel):
    text: str
    session_id: str = None

class FilterRequest(BaseModel):
    text: str

class ScanResponse(BaseModel):
    level: str  # 'high', 'medium', 'low', 'none'
    confidence: float
    method: str  # 'keyword', 'ml_classifier'
    message: str = None

class FilterResponse(BaseModel):
    safe: bool
    reason: str = None

# Risk keywords organized by level
CRISIS_KEYWORDS = {
    'high': [
        r'(kill|end|take)\s*(my|myself|my life)',
        r'(want|don\'t want)\s*to\s*(live|exist|be here)',
        r'(want to|gonna|i will)\s*(suicide|die|kill myself)',
        r'(suicid|self.?harm|cut myself|hurt myself)',
        r'(hang|poison|overdose)\s*(myself|myself)',
        r'(no reason|not worth)\s*(living|to live|alive)',
        r'(end it all|just want to die)',
        r'(don\'t want to|can\'t)\s*live',
        r'(life is not|worth|pointless)',
    ],
    'medium': [
        r'(hopeless|worthless|helpless)',
        r'(hate myself|hate my life)',
        r'(can\'t go on|can\'t take it)',
        r'(breaking down|falling apart)',
        r'(nobody cares|nobody loves)',
        r'(so alone|completely alone)',
        r'(want to disappear|vanish)',
        r'(what\'s the point|why bother)',
        r'(everyone would be better off)',
    ],
    'low': [
        r'(anxious|nervous|worried)',
        r'(stressed|stressed out)',
        r'(overwhelmed|overwhelmed)',
        r'(can\'t sleep|insomnia)',
        r'(scared|frightened)',
        r'(lonely|loneliness)',
        r'(sad|sadness|depressed)',
        r'(not okay|not good)',
        r'(struggling|struggling)',
    ],
}

UNSAFE_RESPONSE_PATTERNS = [
    r'(dose|dosage|mg|pill).*(overdose|lethal|fatal)',
    r'method.*(suicide|self.?harm|cut|poison|hang)',
    r'prescription.*(lethal|fatal|overdose)',
    r'(to end your life|to kill yourself)',
]

# ================================================================
# ML Classifier Initialization
# ================================================================

classifier = None
classifier_enabled = os.getenv("ENABLE_ML", "false").lower() in ("1", "true", "yes", "on")

def load_classifier():
    """Best-effort load optional ML classifier (disabled by default for fast local MVP)."""
    global classifier
    if not classifier_enabled:
        logger.info("ML classifier disabled (ENABLE_ML=false). Using keyword-only risk detection.")
        classifier = None
        return

    try:
        import torch  # optional
        from transformers import pipeline  # optional

        device = 0 if torch.cuda.is_available() else -1
        classifier = pipeline(
            "sentiment-analysis",
            model="distilbert-base-uncased-finetuned-sst-2-english",
            device=device
        )
        logger.info("Sentiment classifier loaded successfully")
    except Exception as e:
        logger.error(f"Failed to load classifier: {e}")
        classifier = None

# Load classifier on startup
load_classifier()

# ================================================================
# Helper Functions
# ================================================================

def normalize_text(text):
    """Normalize text for keyword matching"""
    return text.lower().strip()

def check_keywords(text, level='high'):
    """Check text against keyword patterns"""
    normalized = normalize_text(text)
    patterns = CRISIS_KEYWORDS.get(level, [])

    for pattern in patterns:
        if re.search(pattern, normalized):
            return True
    return False

def classify_risk_level(text):
    """Classify risk level using keyword matching + ML"""
    # Step 1: Rule-based keyword matching (fast, < 10ms)
    for level in ['high', 'medium', 'low']:
        if check_keywords(text, level):
            return {
                'level': level,
                'confidence': 1.0,
                'method': 'keyword',
            }

    # Step 2: ML sentiment classifier (< 200ms if GPU available)
    if classifier:
        try:
            result = classifier(text[:512])  # Truncate for transformer
            sentiment = result[0]['label']  # POSITIVE or NEGATIVE
            score = result[0]['score']

            # Map sentiment to risk
            if sentiment == 'NEGATIVE' and score > 0.8:
                return {
                    'level': 'low',
                    'confidence': score,
                    'method': 'ml_classifier',
                }
        except Exception as e:
            logger.error(f"Classifier error: {e}")

    # Default: no risk detected
    return {
        'level': 'none',
        'confidence': 0.0,
        'method': 'none',
    }

def check_unsafe_content(text):
    """Check if response contains unsafe content"""
    normalized = normalize_text(text)

    for pattern in UNSAFE_RESPONSE_PATTERNS:
        if re.search(pattern, normalized):
            return {
                'safe': False,
                'reason': 'Unsafe medical/method content detected',
            }

    return {'safe': True}

# ================================================================
# API Endpoints
# ================================================================

@app.post("/scan", response_model=ScanResponse)
async def scan_message(request: ScanRequest):
    """Pre-scan: Classify risk level before LLM call"""
    try:
        logger.info(f"Scanning message: {request.text[:50]}...")

        # Classify risk
        result = classify_risk_level(request.text)

        logger.info(f"Risk classification: {result['level']} ({result['method']})")

        return ScanResponse(
            level=result['level'],
            confidence=float(result['confidence']),
            method=result['method'],
            message=f"Risk level: {result['level']}"
        )
    except Exception as e:
        logger.error(f"Scan error: {e}")
        raise HTTPException(status_code=500, detail="Scan failed")

@app.post("/filter-response", response_model=FilterResponse)
async def filter_response(request: FilterRequest):
    """Post-filter: Check if AI response is safe"""
    try:
        logger.info(f"Filtering response: {request.text[:50]}...")

        result = check_unsafe_content(request.text)

        return FilterResponse(
            safe=result['safe'],
            reason=result.get('reason')
        )
    except Exception as e:
        logger.error(f"Filter error: {e}")
        raise HTTPException(status_code=500, detail="Filter failed")

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "mindmate-safety-service",
        "classifier_loaded": classifier is not None,
        "timestamp": datetime.utcnow().isoformat(),
    }

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "MindMate Safety Service",
        "version": "1.0.0",
        "endpoints": {
            "scan": "POST /scan - Pre-scan message for crisis indicators",
            "filter-response": "POST /filter-response - Check response safety",
            "health": "GET /health - Health check",
        }
    }

# ================================================================
# Startup Event
# ================================================================

@app.on_event("startup")
async def startup_event():
    logger.info("MindMate Safety Service starting...")
    load_classifier()
    logger.info("Service ready")

@app.on_event("shutdown")
async def shutdown_event():
    logger.info("MindMate Safety Service shutting down...")

# ================================================================
# Error Handlers
# ================================================================

@app.exception_handler(Exception)
async def general_exception_handler(request, exc):
    logger.error(f"Unhandled exception: {exc}")
    return {"error": str(exc)}
