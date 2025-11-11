from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel
from typing import List, Dict, Optional
import tempfile
import os
import requests

from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
import re
app = FastAPI()

mt_cache: Dict[str, Dict[str, object]] = {}
M2M_REPO = "facebook/m2m100_418M"
m2m_tokenizer = None
m2m_model = None
translation_cache: Dict[str, str] = {}
tts_cache: Dict[str, str] = {}  # Cache for TTS audio files

def preserve_train_names(text: str) -> tuple[str, list[str]]:
    train_pattern = r'\b[A-Z][a-zA-Z]+\s+Express\b'
    train_names = re.findall(train_pattern, text)
    placeholder_text = text
    for i, train_name in enumerate(train_names):
        placeholder_text = placeholder_text.replace(train_name, f"TRAIN_NAME_{i}")
    return placeholder_text, train_names

def restore_train_names(text: str, train_names: list[str]) -> str:
    for i, train_name in enumerate(train_names):
        # Handle various case variations and language-specific patterns that M2M-100 might produce
        patterns = [
            f"TRAIN_NAME_{i}",
            f"train_NAME_{i}",
            f"Train_NAME_{i}",
            f"TRAIN_name_{i}",
            f"train_name_{i}",
            f"Train_name_{i}",
            f"TRAIN_NAME {i}",  # Arabic with space
            f"train_NAME {i}",
            f"Train_NAME {i}",
            f"TRAIN_name {i}",
            f"train_name {i}",
            f"Train_name {i}",
            # Language-specific variations
            f"Latih_NAME_{i}",  # Indonesian
            f"latih_NAME_{i}",
            f"LATIH_NAME_{i}",
            f"Latih_name_{i}",
            f"latih_name_{i}",
            f"LATIH_name_{i}",
            f"Latih_NAME {i}",
            f"latih_NAME {i}",
            f"LATIH_NAME {i}",
            f"Latih_name {i}",
            f"latih_name {i}",
            f"LATIH_name {i}",
            # Additional patterns for problematic languages
            f"train_NAME_{i}",  # Urdu/Arabic
            f"Train_NAME_{i}",
            f"TRAIN_NAME_{i}",
            f"train_name_{i}",
            f"Train_name_{i}",
            f"TRAIN_name_{i}",
            # With spaces (common in Arabic/Urdu)
            f"train_NAME {i}",
            f"Train_NAME {i}",
            f"TRAIN_NAME {i}",
            f"train_name {i}",
            f"Train_name {i}",
            f"TRAIN_name {i}",
            # More aggressive patterns for stubborn cases
            f"TRAIN_NAME_{i}",
            f"train_NAME_{i}",
            f"Train_NAME_{i}",
            f"TRAIN_name_{i}",
            f"train_name_{i}",
            f"Train_name_{i}",
            # With different spacing
            f"TRAIN_NAME_{i}",
            f"train_NAME_{i}",
            f"Train_NAME_{i}",
            f"TRAIN_name_{i}",
            f"train_name_{i}",
            f"Train_name_{i}",
        ]
        for pattern in patterns:
            text = text.replace(pattern, train_name)
        
        # Also try regex-based replacement for stubborn cases
        import re
        # Match any variation of TRAIN_NAME_X with any case and spacing
        pattern_regex = re.compile(rf'train\s*name\s*_{i}', re.IGNORECASE)
        text = pattern_regex.sub(train_name, text)
        
        # Match any variation with spaces
        pattern_regex2 = re.compile(rf'train\s*name\s*{i}', re.IGNORECASE)
        text = pattern_regex2.sub(train_name, text)
        
    return text

def get_m2m():
    global m2m_tokenizer, m2m_model
    if m2m_tokenizer is None or m2m_model is None:
        m2m_tokenizer = AutoTokenizer.from_pretrained(M2M_REPO)
        m2m_model = AutoModelForSeq2SeqLM.from_pretrained(M2M_REPO)
    return m2m_tokenizer, m2m_model

def warmup_model():
    tok, model = get_m2m()
    sample = "Train 12627 Karnataka Express is ready to depart from Platform 6."
    tok.src_lang = "en"
    inputs = tok(sample, return_tensors="pt")
    forced_bos = tok.get_lang_id("hi")
    _ = model.generate(**inputs, forced_bos_token_id=forced_bos, max_new_tokens=8)

@app.on_event("startup")
def on_startup():
    # Skip model warmup during startup to avoid blocking
    print("Server starting up...")
    
    # gTTS doesn't need pre-loading
    if GTTS_AVAILABLE:
        print("gTTS ready for Indian language TTS")
    
    print("Server ready - models will load on first use")


# Try to import gTTS for better Indian language support
try:
    from gtts import gTTS
    import io
    GTTS_AVAILABLE = True
    print("gTTS available - will use for Indian languages")
except Exception as e:
    GTTS_AVAILABLE = False
    print(f"gTTS not available, using edge-tts fallback: {e}")

# Edge TTS not used in Coqui-only mode
from faster_whisper import WhisperModel

# Optional Coqui TTS (XTTS v2) support
COQUI_ENABLED = False
COQUI_MODEL = None
COQUI_VOICE_REFERENCE = None
try:
    from TTS.api import TTS as COQUI_TTS
    # Users can set COQUI_TTS_MODEL env to override default
    COQUI_MODEL_NAME = os.getenv("COQUI_TTS_MODEL", "tts_models/multilingual/multi-dataset/xtts_v2")
    # Lazy-load on first use to avoid long startup
    COQUI_ENABLED = True
except Exception as e:
    print(f"Coqui TTS not available: {e}")
    COQUI_ENABLED = False

LANGS = [
    "en","hi","ta","te","bn",
    "gu","kn","ml","mr","pa","ur",
    "es","fr","de","it","pt","ru","tr",
    "ar","zh","ja","ko","id","th","vi"
]
ISO_MAP = {
    "en":"en","hi":"hi","ta":"ta","te":"te","bn":"bn","gu":"gu","kn":"kn","ml":"ml","mr":"mr","pa":"pa","ur":"ur",
    "es":"es","fr":"fr","de":"de","it":"it","pt":"pt","ru":"ru","tr":"tr","ar":"ar","zh":"zh","ja":"ja","ko":"ko","id":"id","th":"th","vi":"vi",
}

def translate_external(text: str, target: str) -> str:
    try:
        tgt = ISO_MAP.get(target, target)
        # Try LibreTranslate
        url = os.getenv("LIBRETRANSLATE_URL", "https://libretranslate.com/translate")
        r = requests.post(url, json={"q": text, "source": "en", "target": tgt, "format": "text"}, timeout=15)
        if r.ok:
            data = r.json()
            out = data.get("translatedText")
            if out and isinstance(out, str):
                return out
    except Exception:
        pass
    try:
        # Fallback to MyMemory
        tgt = ISO_MAP.get(target, target)
        mm = requests.get(
            "https://api.mymemory.translated.net/get",
            params={"q": text, "langpair": f"en|{tgt}"}, timeout=15,
        )
        if mm.ok:
            data = mm.json()
            out = (data.get("responseData") or {}).get("translatedText")
            if out and isinstance(out, str):
                return out
    except Exception:
        pass
    return text



class TranslatePayload(BaseModel):
    text: str
    targetLanguages: List[str]


class TTSPayload(BaseModel):
    text: str
    language: str
    speaker_wav: Optional[str] = None


@app.post("/translate")
def translate(p: TranslatePayload):
    if not p.text or not p.targetLanguages:
        raise HTTPException(status_code=400, detail="Invalid payload")

    placeholder_text, train_names = preserve_train_names(p.text)
    
    translations: Dict[str, str] = {}

    def translate_lang(lang: str) -> None:
        if lang == "en":
            translations[lang] = p.text
            return
        if lang not in LANGS:
            translations[lang] = p.text
            return
        try:
            cache_key = f"{lang}::" + placeholder_text
            if cache_key in translation_cache:
                translations[lang] = restore_train_names(translation_cache[cache_key], train_names)
                return
            tok2, model2 = get_m2m()
            lang_codes = {
                "hi": "hi", "ta": "ta", "te": "te", "bn": "bn", "gu": "gu", "kn": "kn",
                "ml": "ml", "mr": "mr", "pa": "pa", "ur": "ur", "es": "es", "fr": "fr",
                "de": "de", "it": "it", "pt": "pt", "ru": "ru", "tr": "tr", "ar": "ar",
                "zh": "zh", "ja": "ja", "ko": "ko", "id": "id", "th": "th", "vi": "vi"
            }
            tok2.src_lang = "en"
            inputs = tok2(placeholder_text, return_tensors="pt")
            forced_bos = tok2.get_lang_id(lang_codes.get(lang, lang))
            outputs = model2.generate(**inputs, forced_bos_token_id=forced_bos, max_new_tokens=256)
            out = tok2.batch_decode(outputs, skip_special_tokens=True)[0]
            text_out = out.strip()
            if lang == "kn":
                text_out = text_out.replace("ವಿಮಾನ ನಿಲ್ದಾಣ", "ಪ್ಲಾಟ್‌ಫಾರ್ಮ್").replace("ಎರಿಪೋರ್ಟ್", "ಪ್ಲಾಟ್‌ಫಾರ್ಮ್")
            if not text_out or text_out == placeholder_text:
                # Fallback to external service per-language
                text_out = translate_external(placeholder_text, lang)
            translated = restore_train_names(text_out, train_names)
            translation_cache[cache_key] = text_out
            translations[lang] = translated
        except Exception as e:
            print(f"Translation error for {lang}: {e}")
            translations[lang] = p.text
    # Parallelize over languages
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(max_workers=min(8, len(p.targetLanguages))) as ex:
        for lang in p.targetLanguages:
            ex.submit(translate_lang, lang)
    return {"translations": translations}


VOICE_MAP = {
    # English
    "en": "en-US-GuyNeural",
    # Indic languages
    "hi": "hi-IN-MadhurNeural",
    "ta": "ta-IN-ValluvarNeural",
    "te": "te-IN-ShrutiNeural",
    "bn": "bn-IN-TanishaaNeural",
    "gu": "gu-IN-DhwaniNeural",
    "kn": "kn-IN-GaganNeural",
    "ml": "ml-IN-MidhunNeural",
    "mr": "mr-IN-ManoharNeural",
    "pa": "pa-IN-NoorPreetNeural",
    "ur": "ur-PK-AsadNeural",
    # European languages
    "es": "es-ES-AlvaroNeural",
    "fr": "fr-FR-DeniseNeural",
    "de": "de-DE-KatjaNeural",
    "it": "it-IT-IsabellaNeural",
    "pt": "pt-BR-AntonioNeural",
    "ru": "ru-RU-DmitryNeural",
    "tr": "tr-TR-AhmetNeural",
    "ar": "ar-SA-HamedNeural",
    # East Asian
    "zh": "zh-CN-XiaoxiaoNeural",
    "ja": "ja-JP-NanamiNeural",
    "ko": "ko-KR-SunHiNeural",
    # SE Asia
    "id": "id-ID-ArdiNeural",
    "th": "th-TH-PremwadeeNeural",
    "vi": "vi-VN-HoaiMyNeural",
}

@app.post("/tts")
async def tts_endpoint(p: TTSPayload):
    if not p.text or not p.language:
        raise HTTPException(status_code=400, detail="Invalid payload")

    # Check cache first
    cache_key = f"{p.language}:{p.text}"
    if cache_key in tts_cache and os.path.exists(tts_cache[cache_key]):
        return FileResponse(tts_cache[cache_key], media_type="audio/mpeg", filename="output.mp3")

    # Prepare text for digit-by-digit reading of train numbers
    import re
    prepared_text = re.sub(r'\d{2,}', lambda m: ' '.join(m.group()), p.text)

    # Try gTTS first for Indian languages (better support for Indic scripts/pronunciation)
    if GTTS_AVAILABLE and p.language in ["hi", "ta", "te", "bn", "gu", "kn", "ml", "mr", "pa", "ur"]:
        try:
            # gTTS language mapping for Indian languages
            gtts_lang_map = {
                "hi": "hi", "ta": "ta", "te": "te", "bn": "bn", "gu": "gu", 
                "kn": "kn", "ml": "ml", "mr": "mr", "pa": "pa", "ur": "ur"
            }
            
            tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".mp3")
            tmp.close()
            
            # Use gTTS for Indian languages
            tts = gTTS(text=prepared_text, lang=gtts_lang_map.get(p.language, "en"), slow=False)
            tts.save(tmp.name)
            
            # Cache the file
            tts_cache[cache_key] = tmp.name
            
            return FileResponse(tmp.name, media_type="audio/mpeg", filename="output.mp3")
        except Exception as gtts_error:
            print(f"gTTS failed for {p.language}: {gtts_error}")
            # Fall through to Edge TTS

    # Try Coqui XTTS v2 next if available (multilingual)
    if COQUI_ENABLED:
        try:
            global COQUI_MODEL
            if COQUI_MODEL is None:
                # device selection
                device = "cuda" if os.getenv("COQUI_TTS_DEVICE", "cpu").lower() == "cuda" else "cpu"
                COQUI_MODEL = COQUI_TTS(COQUI_MODEL_NAME)
                try:
                    COQUI_MODEL.to(device)
                except Exception:
                    pass

            tmp_wav = tempfile.NamedTemporaryFile(delete=False, suffix=".wav")
            tmp_wav.close()

            # Optional voice cloning
            speaker_wav_path = None
            if p.speaker_wav:
                try:
                    r = requests.get(p.speaker_wav, timeout=15)
                    if r.ok:
                        speaker_tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".wav")
                        speaker_tmp.write(r.content)
                        speaker_tmp.flush()
                        speaker_tmp.close()
                        speaker_wav_path = speaker_tmp.name
                except Exception:
                    speaker_wav_path = None

            coqui_lang_map = {
                "hi": "hi", "ta": "ta", "te": "te", "bn": "bn", "gu": "gu",
                "kn": "kn", "ml": "ml", "mr": "mr", "pa": "pa", "ur": "ur",
                "en": "en", "es": "es", "fr": "fr", "de": "de", "it": "it",
                "pt": "pt", "ru": "ru", "tr": "tr", "ar": "ar", "zh": "zh",
                "ja": "ja", "ko": "ko", "id": "id", "th": "th", "vi": "vi",
            }
            target_lang = coqui_lang_map.get(p.language, "en")

            COQUI_MODEL.tts_to_file(
                text=prepared_text,
                file_path=tmp_wav.name,
                speaker_wav=speaker_wav_path,
                language=target_lang,
            )

            try:
                import subprocess
                mp3_path = tempfile.NamedTemporaryFile(delete=False, suffix=".mp3")
                mp3_path.close()
                subprocess.run(["ffmpeg", "-y", "-i", tmp_wav.name, mp3_path.name], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                out_path = mp3_path.name
            except Exception:
                out_path = tmp_wav.name

            tts_cache[cache_key] = out_path
            media_type = "audio/mpeg" if out_path.endswith(".mp3") else "audio/wav"
            return FileResponse(out_path, media_type=media_type, filename=f"output.{out_path.split('.')[-1]}")
        except Exception as coqui_error:
            print(f"Coqui TTS failed for {p.language}: {coqui_error}")

    # Fallback to Edge TTS for non-Indian languages or if gTTS fails
    try:
        import edge_tts
        voice = VOICE_MAP.get(p.language, "en-US-AriaNeural")
        
        tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".mp3")
        tmp.close()
        
        communicate = edge_tts.Communicate(prepared_text, voice)
        await communicate.save(tmp.name)
        
        # Cache the file
        tts_cache[cache_key] = tmp.name
        
        return FileResponse(tmp.name, media_type="audio/mpeg", filename="output.mp3")
    except Exception as edge_error:
        print(f"Edge TTS failed for {p.language}: {edge_error}")
        return JSONResponse({"error": "TTS unavailable", "fallback": True, "text": prepared_text})

class ASRPayload(BaseModel):
    audio_url: Optional[str] = None

whisper_model: Optional[WhisperModel] = None

def get_whisper():
    global whisper_model
    if whisper_model is None:
        whisper_model = WhisperModel("small", device="cpu", compute_type="int8")
    return whisper_model

@app.post("/asr")
async def asr_endpoint(p: ASRPayload):
    if not p.audio_url:
        raise HTTPException(status_code=400, detail="audio_url is required")
    try:
        r = requests.get(p.audio_url, timeout=20)
        r.raise_for_status()
        tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".mp3")
        tmp.write(r.content)
        tmp.flush()
        tmp.close()
        model = get_whisper()
        segments, info = model.transcribe(tmp.name, beam_size=1, vad_filter=True)
        text = "".join(s.text for s in segments).strip()
        os.unlink(tmp.name)
        return JSONResponse({"text": text, "language": info.language})
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"ASR failed: {e}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8001)
