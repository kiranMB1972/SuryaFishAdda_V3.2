package com.webnine.suryafishadda.v2.narration;

import java.util.Map;

/** The few fixed sentences the menu narration needs, per language. Tulu and Konkani are written in Kannada letters and use the Kannada text. */
final class NarrationTemplates {
    record Words(String intro, String rupees, String outro) {}

    private static final Map<String, Words> W = Map.ofEntries(
        Map.entry("en", new Words("Welcome to the order screen. Here is our menu.", "{n} rupees",
            "Tap plus to add a dish, or press the gold mic and say your order.")),
        Map.entry("kn", new Words("ಆರ್ಡರ್ ಪರದೆಗೆ ಸ್ವಾಗತ. ಇಲ್ಲಿದೆ ನಮ್ಮ ಮೆನು.", "{n} ರೂಪಾಯಿ",
            "ಒಂದು ಖಾದ್ಯ ಸೇರಿಸಲು ಪ್ಲಸ್ ಒತ್ತಿ, ಅಥವಾ ಚಿನ್ನದ ಮೈಕ್ ಒತ್ತಿ ನಿಮ್ಮ ಆರ್ಡರ್ ಹೇಳಿ.")),
        Map.entry("ta", new Words("ஆர்டர் திரைக்கு வரவேற்கிறோம். இதோ எங்கள் மெனு.", "{n} ரூபாய்",
            "ஒரு உணவைச் சேர்க்க பிளஸ் தொடுங்கள், அல்லது தங்க மைக்கை அழுத்தி உங்கள் ஆர்டரைச் சொல்லுங்கள்.")),
        Map.entry("te", new Words("ఆర్డర్ స్క్రీన్‌కు స్వాగతం. ఇదిగో మా మెనూ.", "{n} రూపాయలు",
            "వంటకాన్ని చేర్చడానికి ప్లస్ నొక్కండి, లేదా బంగారు మైక్ నొక్కి మీ ఆర్డర్ చెప్పండి.")),
        Map.entry("ml", new Words("ഓർഡർ സ്ക്രീനിലേക്ക് സ്വാഗതം. ഇതാ ഞങ്ങളുടെ മെനു.", "{n} രൂപ",
            "ഒരു വിഭവം ചേർക്കാൻ പ്ലസ് അമർത്തുക, അല്ലെങ്കിൽ സ്വർണ്ണ മൈക്ക് അമർത്തി ഓർഡർ പറയുക.")),
        Map.entry("hi", new Words("ऑर्डर स्क्रीन पर आपका स्वागत है। यह रहा हमारा मेनू।", "{n} रुपये",
            "व्यंजन जोड़ने के लिए प्लस दबाएँ, या सुनहरा माइक दबाकर अपना ऑर्डर बोलें।")),
        Map.entry("sa", new Words("आदेशपटले स्वागतम्। इदं अस्माकं भोजनपत्रम्।", "{n} रूप्यकाणि",
            "व्यञ्जनं योजयितुं प्लस् नुदत, अथवा सुवर्णध्वनिग्राहकं नुदित्वा आदेशं वदत।")),
        Map.entry("ur", new Words("آرڈر اسکرین میں خوش آمدید۔ یہ رہا ہمارا مینو۔", "{n} روپے",
            "ڈش شامل کرنے کے لیے پلس دبائیں، یا سنہری مائیک دبا کر اپنا آرڈر بولیں۔")),
        Map.entry("ar", new Words("مرحبًا بك في شاشة الطلب. هذه قائمتنا.", "{n} روبية",
            "اضغط زر الزائد لإضافة طبق، أو اضغط الميكروفون الذهبي وانطق طلبك.")),
        Map.entry("fa", new Words("به صفحه سفارش خوش آمدید. این هم منوی ما.", "{n} روپیه",
            "برای افزودن غذا دکمه به‌علاوه را بزنید، یا میکروفون طلایی را بزنید و سفارش بگویید.")),
        Map.entry("es", new Words("Bienvenido a la pantalla de pedidos. Este es nuestro menú.", "{n} rupias",
            "Toca más para añadir un plato, o pulsa el micrófono dorado y di tu pedido.")),
        Map.entry("fr", new Words("Bienvenue sur l'écran de commande. Voici notre menu.", "{n} roupies",
            "Appuyez sur plus pour ajouter un plat, ou sur le micro doré et dites votre commande.")));

    static Words forLang(String lang) {
        String l = lang == null ? "en" : lang.toLowerCase();
        if (l.equals("tcy") || l.equals("kok")) l = "kn";
        String[] more = com.webnine.suryafishadda.v24.intlmore.MoreLanguages.narration(l);   // V2.4: Italian, Portuguese
        if (more != null) return new Words(more[0], more[1], more[2]);
        return W.getOrDefault(l, W.get("en"));
    }

    private NarrationTemplates() {}
}
