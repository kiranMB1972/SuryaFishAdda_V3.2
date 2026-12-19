// V3.1 words of the Learn button (owner, Dec 11 2026). First version: native check welcome. Missing language -> English.
export const LEARN_30 = {
  en: { learn: 'Learn', learnTitle: 'Learn a language (free YouTube lessons)', learnPick: 'Language to learn', learnLesson: 'Lesson', learnNone: 'No lessons are set for this language yet. The admin can add links (Admin > AIR & songs).', learnClose: 'Close', learnNote: 'Free lessons played by YouTube\'s own player.', learnGo: 'Free {name} lessons on YouTube' },
  kn: { learn: 'ಕಲಿಯಿರಿ', learnTitle: 'ಭಾಷೆ ಕಲಿಯಿರಿ (ಉಚಿತ YouTube ಪಾಠಗಳು)', learnPick: 'ಕಲಿಯುವ ಭಾಷೆ', learnLesson: 'ಪಾಠ', learnNone: 'ಈ ಭಾಷೆಗೆ ಇನ್ನೂ ಪಾಠಗಳಿಲ್ಲ. ಅಡ್ಮಿನ್ ಲಿಂಕ್ ಸೇರಿಸಬಹುದು.', learnClose: 'ಮುಚ್ಚಿ', learnNote: 'YouTube ನ ಸ್ವಂತ ಪ್ಲೇಯರ್‌ನಲ್ಲಿ ಉಚಿತ ಪಾಠಗಳು.', learnGo: 'YouTube ನಲ್ಲಿ ಉಚಿತ {name} ಪಾಠಗಳು' },
  hi: { learn: 'सीखें', learnTitle: 'भाषा सीखें (मुफ़्त YouTube पाठ)', learnPick: 'सीखने की भाषा', learnLesson: 'पाठ', learnNone: 'इस भाषा के पाठ अभी नहीं हैं। एडमिन लिंक जोड़ सकता है।', learnClose: 'बंद करें', learnNote: 'YouTube के अपने प्लेयर में मुफ़्त पाठ।', learnGo: 'YouTube पर मुफ़्त {name} पाठ' },
  ta: { learn: 'கற்க', learnTitle: 'மொழி கற்க (இலவச YouTube பாடங்கள்)', learnPick: 'கற்கும் மொழி', learnLesson: 'பாடம்', learnNone: 'இந்த மொழிக்கு பாடங்கள் இன்னும் இல்லை. நிர்வாகி இணைப்புகளைச் சேர்க்கலாம்.', learnClose: 'மூடு', learnNote: 'YouTube இன் சொந்த பிளேயரில் இலவச பாடங்கள்.', learnGo: 'YouTube இல் இலவச {name} பாடங்கள்' },
  te: { learn: 'నేర్చుకో', learnTitle: 'భాష నేర్చుకోండి (ఉచిత YouTube పాఠాలు)', learnPick: 'నేర్చుకునే భాష', learnLesson: 'పాఠం', learnNone: 'ఈ భాషకు ఇంకా పాఠాలు లేవు. అడ్మిన్ లింకులు జోడించవచ్చు.', learnClose: 'మూసివేయి', learnNote: 'YouTube స్వంత ప్లేయర్‌లో ఉచిత పాఠాలు.', learnGo: 'YouTube లో ఉచిత {name} పాఠాలు' },
  es: { learn: 'Aprender', learnTitle: 'Aprende un idioma (lecciones gratis de YouTube)', learnPick: 'Idioma a aprender', learnLesson: 'Lección', learnNone: 'Aún no hay lecciones para este idioma. El administrador puede añadir enlaces.', learnClose: 'Cerrar', learnNote: 'Lecciones gratis en el reproductor de YouTube.', learnGo: 'Lecciones gratis de {name} en YouTube' },
  fr: { learn: 'Apprendre', learnTitle: 'Apprendre une langue (cours YouTube gratuits)', learnPick: 'Langue à apprendre', learnLesson: 'Leçon', learnNone: 'Pas encore de leçons pour cette langue. L\'administrateur peut ajouter des liens.', learnClose: 'Fermer', learnNote: 'Cours gratuits dans le lecteur YouTube.', learnGo: 'Cours gratuits de {name} sur YouTube' },
};
// V5.0: Russian, Mandarin, Japanese and Korean are switched off for now (owner, Dec 17 2026) - kept here to bring back later:
//   ['ru', 'Русский · Russian'], ['zh', '中文 · Mandarin'], ['ja', '日本語 · Japanese'], ['ko', '한국어 · Korean']
Object.assign(LEARN_30, {
  ml: { learn: 'പഠിക്കുക', learnTitle: 'ഭാഷ പഠിക്കുക (സൗജന്യ YouTube പാഠങ്ങൾ)', learnGo: 'YouTube-ൽ സൗജന്യ {name} പാഠങ്ങൾ', learnClose: 'അടയ്ക്കുക' },
  ur: { learn: 'سیکھیں', learnTitle: 'زبان سیکھیں (مفت YouTube اسباق)', learnGo: 'YouTube پر مفت {name} اسباق', learnClose: 'بند کریں' },
  ar: { learn: 'تعلّم', learnTitle: 'تعلّم لغة (دروس YouTube مجانية)', learnGo: 'دروس {name} مجانية على YouTube', learnClose: 'إغلاق' },
  fa: { learn: 'یاد بگیرید', learnTitle: 'یادگیری زبان (درس‌های رایگان YouTube)', learnGo: 'درس‌های رایگان {name} در YouTube', learnClose: 'بستن' },
  it: { learn: 'Impara', learnTitle: 'Impara una lingua (lezioni YouTube gratuite)', learnGo: 'Lezioni gratuite di {name} su YouTube', learnClose: 'Chiudi' },
  pt: { learn: 'Aprender', learnTitle: 'Aprenda um idioma (aulas gratuitas do YouTube)', learnGo: 'Aulas gratuitas de {name} no YouTube', learnClose: 'Fechar' },
});
export const LEARN_LANGS = [['es', 'Español · Spanish'], ['fr', 'Français · French']];   // lessons played inside the app

/** V5.0: the other 14 languages (12 spoken + Italian, Portuguese) open a free beginner-lesson search on YouTube - it never goes stale. */
export const embeddedLearn = (code) => LEARN_LANGS.some(([c]) => c === code);
export const learnSearchUrl = (english) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent('Learn ' + english + ' for beginners');

/** The address YouTube's own embedded player is shown from (visible player, as YouTube requires). */
export function embedUrl(item) {
  if (!item || !item.id) return '';
  const id = encodeURIComponent(item.id);
  return item.kind === 'playlist' ? 'https://www.youtube.com/embed/videoseries?list=' + id : 'https://www.youtube.com/embed/' + id;
}
