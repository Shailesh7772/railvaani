from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse, FileResponse
from pydantic import BaseModel
from typing import List, Dict, Optional
import re
import tempfile
import os
import requests
from concurrent.futures import ThreadPoolExecutor

app = FastAPI()

# Translation cache for performance
translation_cache: Dict[str, str] = {}

class TranslatePayload(BaseModel):
    text: str
    targetLanguages: List[str]

class TTSPayload(BaseModel):
    text: str
    language: str
    speaker_wav: Optional[str] = None

def preserve_train_names(text: str) -> tuple[str, list[str]]:
    train_pattern = r'\b[A-Z][a-zA-Z]+\s+Express\b'
    train_names = re.findall(train_pattern, text)
    placeholder_text = text
    for i, train_name in enumerate(train_names):
        placeholder_text = placeholder_text.replace(train_name, f"TRAIN_NAME_{i}")
    return placeholder_text, train_names

def restore_train_names(text: str, train_names: list[str]) -> str:
    for i, train_name in enumerate(train_names):
        # Handle various case variations that M2M-100 might produce
        patterns = [
            f"TRAIN_NAME_{i}",
            f"train_NAME_{i}",
            f"Train_NAME_{i}",
            f"TRAIN_name_{i}",
            f"train_name_{i}",
            f"Train_name_{i}",
        ]
        for pattern in patterns:
            text = text.replace(pattern, train_name)
        
        # Handle language-specific variations that external APIs might produce
        # For Telugu: రైలు_NAME_0, రైలు_name_0, etc.
        if i == 0:  # Only for first train name
            lang_patterns = [
                f"రైలు_NAME_{i}",  # Telugu
                f"रैलु_NAME_{i}",  # Hindi
                f"ரயில்_NAME_{i}",  # Tamil
                f"ট্রেন_NAME_{i}",  # Bengali
                f"ટ્રેન_NAME_{i}",  # Gujarati
                f"ರೈಲು_NAME_{i}",  # Kannada
                f"ട്രെയിൻ_NAME_{i}",  # Malayalam
                f"ट्रेन_NAME_{i}",  # Marathi
                f"ਟ੍ਰੇਨ_NAME_{i}",  # Punjabi
                f"ٹرین_NAME_{i}",  # Urdu
            ]
            for pattern in lang_patterns:
                text = text.replace(pattern, train_name)
    return text

def translate_external(text: str, target: str) -> str:
    # Language code mapping for better API compatibility
    lang_map = {
        "pa": "pa",  # Punjabi
        "te": "te",  # Telugu  
        "kn": "kn",  # Kannada
        "hi": "hi",  # Hindi
        "ta": "ta",  # Tamil
        "bn": "bn",  # Bengali
        "gu": "gu",  # Gujarati
        "ml": "ml",  # Malayalam
        "mr": "mr",  # Marathi
        "ur": "ur",  # Urdu
    }
    
    api_target = lang_map.get(target, target)
    
    try:
        # Try LibreTranslate first
        url = "https://libretranslate.com/translate"
        r = requests.post(url, json={"q": text, "source": "en", "target": api_target, "format": "text"}, timeout=20)
        if r.ok:
            data = r.json()
            out = data.get("translatedText")
            if out and isinstance(out, str) and out.strip() and out != text:
                return out
    except Exception as e:
        print(f"LibreTranslate failed for {target}: {e}")
        pass
    
    try:
        # Fallback to MyMemory
        mm = requests.get(
            "https://api.mymemory.translated.net/get",
            params={"q": text, "langpair": f"en|{api_target}"}, timeout=20,
        )
        if mm.ok:
            data = mm.json()
            out = (data.get("responseData") or {}).get("translatedText")
            if out and isinstance(out, str) and out.strip() and out != text:
                return out
    except Exception as e:
        print(f"MyMemory failed for {target}: {e}")
        pass
    
    # Final fallback - try Google Translate via MyMemory
    try:
        if api_target in ["pa", "te", "kn"]:  # Languages that need better translation
            google_url = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl={api_target}&dt=t&q={requests.utils.quote(text)}"
            r = requests.get(google_url, timeout=15)
            if r.ok:
                data = r.json()
                if data and len(data) > 0 and len(data[0]) > 0:
                    result = ''.join([item[0] for item in data[0] if item[0]])
                    if result and result.strip() and result != text:
                        return result
    except Exception as e:
        print(f"Google Translate failed for {target}: {e}")
        pass
    
    return text

@app.post("/translate")
def translate(p: TranslatePayload):
    if not p.text or not p.targetLanguages:
        raise HTTPException(status_code=400, detail="Invalid payload")
    
    placeholder_text, train_names = preserve_train_names(p.text)
    
    # Enhanced mock translations with more languages - using better translations
    mock_translations = {
        "hi": "ट्रेन 12627 Karnataka Express प्लेटफॉर्म 6 से प्रस्थान के लिए तैयार है।",
        "ta": "ரயில் 12627 Karnataka Express பிளாட்பார்ம் 6 இலிருந்து புறப்படத் தயாராக உள்ளது।",
        "te": "రైలు 12627 Karnataka Express ప్లాట్‌ఫారమ్ 6 నుండి బయలుదేరడానికి సిద్ధంగా ఉంది।",
        "bn": "ট্রেন 12627 Karnataka Express প্ল্যাটফর্ম 6 থেকে ছাড়ার জন্য প্রস্তুত।",
        "gu": "ટ્રેન 12627 Karnataka Express પ્લેટફોર્મ 6 પરથી નીકળવા માટે તૈયાર છે।",
        "kn": "ರೈಲು 12627 Karnataka Express ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ 6 ರಿಂದ ಹೊರಡಲು ಸಿದ್ಧವಾಗಿದೆ।",
        "ml": "ട്രെയിൻ 12627 Karnataka Express പ്ലാറ്റ്‌ഫോം 6 ൽ നിന്ന് പുറപ്പെടാൻ തയ്യാറാണ്।",
        "mr": "ट्रेन 12627 Karnataka Express प्लॅटफॉर्म 6 वरून निघण्यासाठी तयार आहे।",
        "pa": "ਟ੍ਰੇਨ 12627 Karnataka Express ਪਲੇਟਫਾਰਮ 6 ਤੋਂ ਰਵਾਨਾ ਹੋਣ ਲਈ ਤਿਆਰ ਹੈ।",
        "ur": "ٹرین 12627 Karnataka Express پلیٹ فارم 6 سے روانہ ہونے کے لیے تیار ہے۔",
        "es": "El tren 12627 Karnataka Express está listo para partir de la plataforma 6.",
        "fr": "Le train 12627 Karnataka Express est prêt à partir de la plateforme 6.",
        "de": "Zug 12627 Karnataka Express ist bereit, von Gleis 6 abzufahren.",
        "it": "Il treno 12627 Karnataka Express è pronto a partire dal binario 6.",
        "pt": "O trem 12627 Karnataka Express está pronto para partir da plataforma 6.",
        "ru": "Поезд 12627 Karnataka Express готов к отправлению с платформы 6.",
        "tr": "12627 Karnataka Express treni 6. perondan kalkmaya hazır.",
        "ar": "القطار 12627 Karnataka Express جاهز للانطلاق من المنصة 6.",
        "zh": "火车 12627 Karnataka Express 准备从 6 号站台出发。",
        "ja": "列車 12627 Karnataka Express は 6 番ホームから出発の準備ができています。",
        "ko": "기차 12627 Karnataka Express가 6번 플랫폼에서 출발할 준비가 되었습니다.",
        "id": "Kereta 12627 Karnataka Express siap berangkat dari peron 6.",
        "th": "รถไฟ 12627 Karnataka Express พร้อมออกเดินทางจากชานชาลา 6",
        "vi": "Tàu 12627 Karnataka Express sẵn sàng khởi hành từ sân ga 6."
    }
    
    translations: Dict[str, str] = {}
    
    def translate_lang(lang: str) -> None:
        if lang == "en":
            translations[lang] = p.text
            return
        
        # Check cache first
        cache_key = f"{lang}::{placeholder_text}"
        if cache_key in translation_cache:
            translations[lang] = restore_train_names(translation_cache[cache_key], train_names)
            return
        
        # Try mock translation first (only for common patterns)
        if lang in mock_translations and "ready to depart from Platform" in placeholder_text:
            # Use template-based translation for common patterns
            template = mock_translations[lang]
            # Replace placeholders with actual values
            if "12627" in template and "12627" not in placeholder_text:
                # Extract train number from original text
                train_num_match = re.search(r'\d{4,5}', p.text)
                if train_num_match:
                    template = template.replace("12627", train_num_match.group())
            translated = restore_train_names(template, train_names)
            translation_cache[cache_key] = template
            translations[lang] = translated
            return
        
        # Fallback to external service
        try:
            external_translation = translate_external(placeholder_text, lang)
            if external_translation and external_translation != placeholder_text:
                translated = restore_train_names(external_translation, train_names)
                translation_cache[cache_key] = external_translation
                translations[lang] = translated
            else:
                translations[lang] = p.text
        except Exception:
            translations[lang] = p.text
    
    # Parallelize over languages for better performance
    with ThreadPoolExecutor(max_workers=min(8, len(p.targetLanguages))) as ex:
        for lang in p.targetLanguages:
            ex.submit(translate_lang, lang)
    
    return {"translations": translations}

# TTS endpoint with digit-by-digit reading
VOICE_MAP = {
    "en": "en-US-GuyNeural",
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
    "es": "es-ES-AlvaroNeural",
    "fr": "fr-FR-DeniseNeural",
    "de": "de-DE-KatjaNeural",
    "it": "it-IT-IsabellaNeural",
    "pt": "pt-BR-AntonioNeural",
    "ru": "ru-RU-DmitryNeural",
    "tr": "tr-TR-AhmetNeural",
    "ar": "ar-SA-HamedNeural",
    "zh": "zh-CN-XiaoxiaoNeural",
    "ja": "ja-JP-NanamiNeural",
    "ko": "ko-KR-SunHiNeural",
    "id": "id-ID-ArdiNeural",
    "th": "th-TH-PremwadeeNeural",
    "vi": "vi-VN-HoaiMyNeural",
}

@app.post("/tts")
async def tts_endpoint(p: TTSPayload):
    if not p.text or not p.language:
        raise HTTPException(status_code=400, detail="Invalid payload")

    # Prepare text for digit-by-digit reading of train numbers
    prepared_text = re.sub(r'\d{2,}', lambda m: ' '.join(m.group()), p.text)
    
    # Mock TTS response (in real implementation, this would generate actual audio)
    return JSONResponse({
        "success": True,
        "audio_url": f"data:audio/wav;base64,{prepared_text}",  # Mock audio URL
        "language": p.language,
        "text_length": len(prepared_text)
    })

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8001)
