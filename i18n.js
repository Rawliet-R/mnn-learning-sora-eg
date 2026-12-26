/* ============================================================
   MNN Learning — i18n toggle (ID default / EN overlay)
   ------------------------------------------------------------
   Non-invasive: doesn't touch app.js logic or payment flow.
   Usage in HTML:
     <span data-i18n="nav.home">Home</span>
     <button data-i18n-attr="aria-label:nav.home">...</button>
   New keys just need an entry in dict.en below — anything
   without an English translation silently keeps the original
   Indonesian text (safe fallback, nothing breaks if untranslated).
   ============================================================ */
(function () {
  "use strict";
  var STORAGE_KEY = "mnn_lang";

  // ── Edition flags ─────────────────────────────────────────
  // 'en' = English-only standalone edition (Indonesian UI hidden, not removed).
  // Set window.MNN_EDITION = 'id' before this script to restore the bilingual build.
  // Hostname lock: any host containing "mnn-en" (e.g. mnn-en.rawliet-app.uk) is always the English edition,
  // regardless of window.MNN_EDITION or a stale "mnn_lang" value in localStorage.
  var IS_EN_HOST = /mnn-en/i.test(window.location.hostname || "");
  var EDITION = IS_EN_HOST ? "en" : (window.MNN_EDITION || "en");
  window.MNN_IS_EN_HOST = IS_EN_HOST;
  if (EDITION === "en") { try { localStorage.setItem(STORAGE_KEY, "en"); } catch (e) {} }
  var EDITION_FLAGS = {
    showLanguagePicker: EDITION !== "en",
    showMoreApps: EDITION !== "en",   // "Aplikasi Lainnya" panel
    showDokkai: true,                 // Dokkai: 75 readings, translated to English
    paymentProvider: EDITION === "en" ? "polar" : "tripay"  // EN edition pays through Polar (USD)
  };
  window.MNN_EDITION_FLAGS = EDITION_FLAGS;
  document.documentElement.setAttribute("data-edition", EDITION);
  if (!EDITION_FLAGS.showLanguagePicker) document.documentElement.classList.add("ed-no-langpicker");
  if (!EDITION_FLAGS.showMoreApps) document.documentElement.classList.add("ed-no-moreapps");
  if (!EDITION_FLAGS.showDokkai) document.documentElement.classList.add("ed-no-dokkai");
  if (EDITION_FLAGS.paymentProvider === "polar") document.documentElement.classList.add("ed-polar");

  var dict = {
    en: {
      // bottom nav
      "nav.settings": "Settings",
      "nav.materials": "Materials",
      "kana.wrongLbl": "Wrong",
      "materi.lesson": "Lesson",
      "pm.autoGrp": "Amount filled in automatically",
      "pm.autoGrpSub": "QRIS and e-wallets, just pay",
      "pm.noFee": "No fee",
      "pm.easiest": "Easiest",
      "pm.payWith": "Pay {t} with {m}",
      "pm.vaTitle": "Bank transfer (Virtual Account)",
      "pm.vaSub": "Choose a VA from the same bank as your banking app",
      "pm.vaHint": "Pay the total shown on the button (channel fee included), not the base price.",
      "pm.processing": "Processing…",
      "pm.cmp.yes": "Yes",
      "pm.cmp.lessons": "Lessons",
      "pm.cmp.vocab": "Vocabulary",
      "pm.cmp.bunpou": "Grammar (bunpou)",
      "pm.cmp.kanji": "Kanji + stroke order",
      "pm.cmp.kanjiFree": "N5 part 1",
      "pm.cmp.quiz": "Quiz, Renshū, flashcards",
      "pm.cmp.ch13": "Lessons 1–3",
      "pm.cmp.allCh": "All lessons",
      "pm.cmp.search": "Search all vocabulary",
      "pm.cmp.dokkai": "Dokkai (reading)",
      "pm.cmp.dokFree": "3 N5 passages",
      "pm.cmp.exam": "Exam simulation",
      "pm.cmp.bonus": "Bonus: Kana Learning & JLPT Simulation",
      "pm.cmp.free": "Free",
      "pm.cmp.basics": "Kana, Josuushi, furigana, romaji, audio, dark mode, colour themes",
      "pm.cmp.title": "Free vs Premium",
      "pm.cmp.colFree": "Free",
      "profile.premiumInfoActive": "View Premium info",
      "profile.premiumInfo": "See the benefits & upgrade",
      "common.close": "Close",
      "pm.allAccess": "Premium — All Lessons",
      "dash.dokkaiShort": "Dokkai",
      "quiz.segVocab": "Vocabulary",

      // settings page
      "settings.kicker": "Configuration",
      "settings.title": "Settings",
      "settings.subtitle": "Customize your learning experience for more comfort and effectiveness.",
      "settings.darkmode.label": "Dark Mode",
      "settings.darkmode.desc": "Enable dark mode display",
      "settings.furigana.label": "Show Furigana",
      "settings.furigana.desc": "Reading characters above kanji",
      "settings.romaji.label": "Show Romaji",
      "settings.romaji.desc": "Romaji transliteration for vocabulary",
      "settings.sound.label": "Button Sound",
      "settings.voice.label": "Japanese Voice Test",
      "settings.voice.desc": "Check Japanese voice on this phone for Choukai questions",
      "settings.voice.unsupported": "This browser does not support speech",
      "settings.voice.found": "Detected",
      "settings.voice.ready": "Installed",
      "settings.voice.no": "None",
      "settings.voice.maybe": "Not detected yet. Tap to test.",
      "settings.voice.test": "Test",
      "settings.voice.playing": "Playing…",
      "settings.voice.unsure": "Check by ear",
      "settings.voice.missing": "Japanese voice is not installed",
      "settings.voice.unsureDesc": "Sound played but was not detected as Japanese. Listen to check.",
      "settings.voice.helpTitle": "Japanese voice is not installed",
      "settings.voice.helpAndroid": "Settings > System > Language > Text-to-speech output > Google engine > Install voice data > Japanese. Then tap Test again.",
      "settings.voice.helpIos": "Settings > Accessibility > Spoken Content > Voices > Japanese, then download a voice.",
      "settings.sound.desc": "Interactive click effect on every button press",
      "settings.reminder.label": "Daily Reminder",
      "settings.reminder.desc": "Notification if you haven't studied today",
      "settings.update.label": "Update & Refresh Premium",
      "settings.update.desc": "Check for the latest version and re-sync Premium status from the server",

      // about card
      "about.tagline": "All-in-One Japanese Learning App",
      "about.madeby": "Made by:",
      "about.follow": "Follow & Join",
      "about.wa.sub": "Discuss & learn together",

      // dashboard
      "dashboard.tagline": "Learn consistently, master Japanese.",

      // bunpou detail page
      "bunpou.section.struktur": "Structure",
      "bunpou.section.fungsi": "Function",
      "bunpou.section.kesalahan": "Common Mistakes",
      "bunpou.section.lengkap": "Full Explanation",
      "bunpou.section.creator": "Reibun Creator — Make Your Own Sentence",
      "bunpou.grammar": "Grammar",
      "bunpou.exampleCount": "example sentences",
      "bunpou.beginner": "Beginner",
      "bunpou.intermediate": "Intermediate",
      "bunpou.completed": "Complete",
      "bunpou.read": "Read",
      "bunpou.notRead": "Not read yet",
      "bunpou.practiced": "Practiced",
      "bunpou.status.read": "Already Read",
      "bunpou.status.notRead": "Not Read Yet",
      "bunpou.status.practiced": "Already Practiced",
      "bunpou.status.notPracticed": "Not Practiced Yet",
      "bunpou.accuracy": "Accuracy",
      "bunpou.lastStudied": "Last studied",
      "bunpou.reveal": "Show meaning",
      "bunpou.copy": "Copy",
      "bunpou.noTranslation": "Translation not available yet",
      "bunpou.creatorWrite": "Write your sentence using the",
      "bunpou.creatorGrammar": "grammar point:",
      "bunpou.creatorClear": "Clear",
      "bunpou.creatorCheck": "Check Sentence",
      "bunpou.creatorPlaceholder": "e.g: I am ~",
      "bunpou.drillInfo": "Test your understanding with exercises for this grammar point",
      "bunpou.drillBtn": "Start Practice",
      "bunpou.nextDrill": "Got it! Continue to Practice →",
      "bunpou.exampleHead": "Example Sentences",
      "bunpou.mistake.default1": "Pay attention to Japanese word order: Subject → Object → Predicate (SOV).",
      "bunpou.mistake.default2": "Particles can't be dropped even if it feels natural to skip them in your native language.",
      "bunpou.mistake.te": "Forgetting to convert the verb to the て-form before adding the ending.",
      "bunpou.mistake.ta": "Using the dictionary form instead of the past た-form.",
      "bunpou.mistake.nai": "Forgetting to use the ない negative form correctly.",
      "bunpou.mistake.nide": "Mixing up the particles に (purpose/time) and で (place of activity/tool).",
      "bunpou.mistake.waga": "Swapping は and が — they serve different functions.",
      "bunpou.mistake.no": "Using の in every context, when its function is actually specific to the situation.",

      // dashboard / renshu misc
      "dashboard.completed": "completed",
      "renshu.vocabCount": "vocab",
      "renshu.grammarCount": "grammar patterns",

      // dashboard cards (new)
      "dash.lessons": "Lessons",
      "dash.topicsAvail": "Topics available",
      "dash.vocab": "Vocabulary",
      "dash.wordsLearned": "Words learned",
      "dash.studied": "Studied",
      "dash.today": "Today",
      "dash.madeBy": "Made by",
      "dash.memProgress": "Memorization Progress",
      "dash.startFlashcard": "Start studying flashcards",
      "dash.popular": "POPULAR",
      "dash.examSim": "Exam Simulation",
      "dash.startNow": "Start Now →",
      "dash.60min": "60 Minutes",
      "dash.50q": "50 Questions",
      "dash.origAudio": "Original Audio",
      "dash.highScore": "Highest Score",
      "dash.new": "NEW",
      "dash.counterUnits": "Counting units",
      "nav.stats": "Calendar",
      "fcx.voice": "Audio",
      "fcx.review": "Review",
      "fcx.save": "Save",
      "fcx.mark": "Mark as learned",
      "fcx.done": "Learned",
      "quiz.lessonsUnit": "lessons",
      "quiz.selNone": "Select a lesson",
      "quiz.correctLbl": "Correct",
      "quiz.right": "Correct",
      "kanji.title": "Kanji Learn",
      "kanji.learnedOf": "{a} of {b} kanji learned",
      "dash.hafalanOf": "{n} of {t} words memorized",
      "dash.startLearn": "Start learning",
      "dash.learn": "Learn →",
      "dash.refQuiz": "Reference + Quiz",
      "dash.free": "Free",
      "dash.dokkaiPractice": "Dokkai Practice",
      "dash.dokkaiDesc": "Reading practice N5–N1",
      "dash.45readings": "45 Readings",
      "dash.roadmapProgress": "Roadmap Progress",
      "dash.onRightTrack": "You're on the right track!",
      "dash.viewRoadmap": "View Roadmap →",
      "dash.effectiveTips": "Effective Study Tips",
      "dash.effectiveTipsDesc": "Flip the card to test your memory (Active Recall) → mark what you've learned → repeat what you haven't. Use Quiz to test your understanding.",
      "dash.lessonList": "Lesson List",
      "dash.complete": "Complete!",

      // kotoba flashcard
      "kotoba.other": "Other",
      "kotoba.learned2": "Learned",
      "kotoba.tapToFlip": "Tap to flip",
      "kotoba.meaningLabel": "MEANING",
      "kotoba.prev": "Previous",
      "kotoba.shuffle": "Shuffle",
      "kotoba.next": "Next",
      "kotoba.alreadyLearned": "Learned",
      "kotoba.markLearned": "○ Mark as Learned",
      "kotoba.pattern": "Pattern:",

      // materials page
      "materi.chooseBook": "Choose Book",
      "materi.chooseLesson": "Choose Lesson",
      "materi.overallProgress": "Overall<br>Progress",
      "materi.tabBunpou": "Grammar Material",
      "materi.tabRenshu": "Practice Exercises",
      "materi.tabFlashcard": "Memorization Cards",
      "materi.tabKosakata": "Vocabulary List",
      "materi.materialList": "Material List",
      "materi.sort": "Sort",
      "materi.materialsRead": "materials read",
      "materi.exercisesDone": "exercises completed",
      "renshu.questions": "Questions",
      "renshu.all": "All",
      "renshu.notEnoughVocab": "Not enough vocabulary for this lesson.",
      "renshu.noVocabLesson": "There is no vocabulary in this lesson.",
      "common.back": "Back",
      "common.easy": "Easy",
      "common.medium": "Medium",
      "common.hard": "Hard",
      "common.listen": "Listen",
      "common.of": "of",
      "bunpou.copied": "Copied",
      "bunpou.hideArti": "Hide meaning",
      "dash.allLearned": "All vocabulary memorized!",
      "dash.percentDone": "done",
      "dash.wordsLeft": "words left",
      "kotoba.noExample": "Example sentence not available yet.",
      "materi.bookIII": "Book III",
      "renshu.partikelTitle": "Guess the Particle",
      "renshu.susunTitle": "Arrange the Sentence",
      "renshu.questionOf": "Question",
      "renshu.susunInstruction": "Arrange the following words into the correct sentence:",
      "renshu.yourAnswer": "Your answer:",
      "renshu.availableWords": "Available words:",
      "renshu.retry": "Retry",
      "renshu.checkAnswer": "Check Answer",
      "renshu.seeResult": "See Result →",
      "renshu.nextQuestion": "Next Question →",
      "renshu.correctAnswer": "Correct! Excellent!",
      "renshu.correctIs": "Correct answer:",
      "renshu.twoParticle": "Two Particles",
      "renshu.pickTwoParticles": "Choose the two correct particles:",
      "renshu.pickFirst": "Choose the first particle:",
      "renshu.pickSecond": "Choose the second particle:",
      "renshu.perfect": "Correct! Perfect!",
      "renshu.correctAnswerIs": "Correct answer:",
      "renshu.noExampleBunpou": "No grammar example sentences available yet for this lesson.",
      "renshu.noSentences": "No example sentences available yet to unscramble for this lesson.",
      "renshu.correct": "correct",
      "renshu.menu": "Menu",
      "renshu.tryAgainBtn": "Try Again",
      "renshu.result.excellent": "Amazing! Absolutely perfect!",
      "renshu.result.good": "Great job! Keep practicing!",
      "renshu.result.okay": "Good! Review what you got wrong.",
      "renshu.result.tryagain": "Keep going! Review the material first.",
      "renshu.matchingTitle": "Match the Words",
      "renshu.matched": "matched",
      "renshu.matchingInstruction": "Tap a Japanese word, then tap its meaning",
      "renshu.notEnoughVocabMatch": "Not enough vocabulary for this matching exercise.",
      "renshu.soalTitle": "Multiple Choice Quiz",
      "renshu.whatMeaning": "What does this word mean?",
      "renshu.pickCorrectJP": "Choose the correct Japanese word:",
      "renshu.correctWellDone": "Correct！Well done！",
      "renshu.notEnoughVocabQuiz": "Not enough vocabulary for this quiz.",
      "common.all": "All",
      "dash.upgradePremium": "Upgrade Premium",
      "kotoba.allBooks": "All Books",
      "kotoba.allBooksSub": "View all vocabulary books",
      "kotoba.allVocab": "All Vocabulary",
      "kotoba.cat.adj": "Adjective",
      "kotoba.cat.noun": "Noun",
      "kotoba.cat.other": "Other",
      "kotoba.cat.verb": "Verb",
      "kotoba.categoryLabel": "Word Category",
      "kotoba.catLabel": "Word type",
      "kotoba.catChange": "Change",
      "kotoba.catClose": "Close",
      "kotoba.encyclopedia": "Encyclopedia",
      "kotoba.notLearned": "Not Learned",
      "kotoba.remaining": "Remaining",
      "kotoba.searchPlaceholder": "Search word (Japanese/English/Romaji)...",
      "kotoba.sortByLesson": "By Lesson",
      "kotoba.sortLabel": "Sort:",
      "materi.allLessons": "All Lessons",
      "materi.lessonLabel": "Lesson",
      "settings.language.label": "Language / Bahasa",
      "settings.language.desc": "Switch app language between Indonesian and English",
      "settings.language.pickerTitle": "Select Language",
      "kotoba.favorite": "Favorite",
      "kotoba.favoriteWords": "Favorite words",
      "kotoba.freeChapters": "Lessons 1–3 Free",
      "kotoba.quickLearn": "Quick learn",
      "kotoba.randomOrder": "Random order",
      "kotoba.repeatReview": "Repeat review",
      "kotoba.shuffle2": "Shuffle",
      "kotoba.upgradeAllWords": "Upgrade for all words",
      "kotoba.upgradeToSearch": "Upgrade to search all vocabulary",
      "kotoba.vocabAvailable": "vocabulary available",
      "kotoba.wordsUnit": "words",
      "common.reset": "Reset",
      "quiz.chooseSource": "Choose Question Source",
      "quiz.chooseSourceSub": "Quiz from a specific chapter or all chapters",
      "quiz.kanjiLearnSub": "Learn Kanji the easy way",
      "quiz.startQuiz": "Start Quiz",
      "quiz.vocabQuiz": "Vocabulary Quiz",
      "quiz.vocabQuizSub": "Test your vocabulary understanding",
      "kana.activeCards": "Active Cards",
      "kana.cardsSeen": "Cards Seen",
      "kana.cardsUnit": "cards",
      "kana.chart": "Kana Chart",
      "kana.chooseMode": "Choose Study Mode",
      "kana.daysUnit": "days",
      "kana.filterScript": "Filter Script",
      "kana.heroSub": "Learn Hiragana & Katakana with the Active Recall method.",
      "kana.japaneseScript": "Japanese Script",
      "kana.memorizedUnit": "memorized",
      "kana.progress": "Kana Progress",
      "kana.progressByCategory": "Progress by Category",
      "kana.quizChoice": "Multiple Choice Quiz",
      "kana.quizType": "Type Quiz",
      "materi.bookI": "Book I",
      "materi.bookII": "Book II",
      "dash.lessons1to25": "Lessons 1–25",
      "dash.lessons26to50": "Lessons 26–50",

      // profile + gamification (checkpoint8)
      "profile.premiumMember": "Premium Member",
      "profile.freeMode": "Free Plan",
      "profile.guestName": "Guest",
      "profile.learned": "Learned",
      "profile.progress": "Progress",
      "profile.totalWords": "Total Words",
      "profile.upgradePremium": "Upgrade Premium",
      "profile.lessonsWord": "Lessons",
      "profile.vocabWord": "Vocabulary",
      "profile.upgradeBtn": "Upgrade →",
      "profile.editProfile": "Edit Profile",
      "profile.editProfileSub": "Change name & email",
      "profile.vocabEncyclopedia": "Vocabulary Encyclopedia",
      "profile.vocabEncyclopediaSub": "All words from Books I, II & III",
      "profile.settings": "Settings",
      "profile.settingsSub": "Adjust app preferences",
      "profile.logout": "Log Out",
      "profile.logoutSub": "Sign out of this account",
      "profile.logoutConfirm": "Are you sure you want to log out?",
      "profile.joinedSince": "Member since",
      "profile.displayName": "Display name",
      "profile.emailLocked": "Email (cannot be changed)",
      "profile.saveName": "Save Name",
      "profile.back": "← Back",
      "profile.backToDashboard": "← Back to Dashboard",
      "hdr.guestBadge": "GUEST",
      "hdr.guestBadgeTip": "Guest Mode — Lessons 1–3 free",
      "gate.slogan": "Learn Japanese, one step at a time",
      "about.by": "Made by",
      "gate.tagline": "Japanese learning app",
      "gate.fullName": "Full name",
      "gate.confirmPassword": "Confirm password",
      "gate.signIn": "Sign In",
      "gate.signInSub": "Continue your learning progress",
      "gate.register": "Create Account",
      "gate.registerSub": "Create a new account, free",
      "gate.or": "or",
      "gate.guest": "Guest Mode",
      "gate.guestSub": "Try it first, no account needed · Lessons 1–3 free",
      "gate.forgot": "Forgot Password?",
      "gate.back": "← Back",
      "gate.producedBy": "Made by",
      "auth.titleRegister": "Create Account",
      "auth.titleLogin": "Sign In",
      "auth.submitRegister": "Sign Up",
      "auth.submitLogin": "Sign In",
      "auth.haveAccount": "Already have an account?",
      "auth.noAccount": "Don't have an account?",
      "auth.toggleRegister": "Sign Up",
      "auth.toggleLogin": "Sign In",
      "auth.noAccountSp": "Don't have an account? ",
      "auth.subRegister": "Create an account to save your learning progress",
      "auth.subLogin": "Sign in to save your learning progress",
      "auth.toggleToLogin": "Sign in to an existing account",
      "auth.toggleToRegister": "Sign up now",
      "auth.enterEmail": "Please enter your email.",
      "auth.enterPassword": "Please enter your password.",
      "auth.enterName": "Please enter your name.",
      "auth.confirmPwd": "Please confirm your password.",
      "auth.pwdMismatch": "Passwords don't match.",
      "auth.pwdMismatchLong": "Password and confirmation don't match.",
      "auth.pwdMin": "Password must be at least 6 characters.",
      "auth.enterEmailFirst": "Enter your email first, then tap Forgot Password.",
      "auth.sending": "Sending...",
      "auth.processing": "Processing...",
      "auth.resetSent": "A password reset link was sent to {email}. Check your inbox or spam folder.",
      "auth.slow": "Slow connection or no internet. Please try again.",
      "auth.err.invalidEmail": "Invalid email format.",
      "auth.err.userNotFound": "Account not found. Try signing up first.",
      "auth.err.wrongPassword": "Wrong password. Please try again.",
      "auth.err.emailInUse": "Email is already in use. Try signing in.",
      "auth.err.tooMany": "Too many attempts. Please wait a moment and try again.",
      "auth.err.network": "No internet connection. Please check your network.",
      "auth.err.invalidCred": "Incorrect email or password.",
      "auth.err.disabled": "This account has been disabled. Please contact the admin.",
      "auth.err.notAllowed": "Sign-in is temporarily disabled. Please try again later.",
      "auth.err.recentLogin": "Session expired. Please sign in again.",
      "auth.err.popupClosed": "Sign-in was cancelled. Please try again.",
      "auth.err.differentCred": "This email is already used with a different sign-in method.",
      "auth.err.missingEmail": "Please enter your email.",
      "auth.err.internal": "Server error. Please try again in a moment.",
      "auth.err.generic": "Something went wrong. Please try again.",
      "profile.fullNameLong": "Your full name",
      "profile.signInTitle": "Sign In",
      "pm.badge": "Premium Member",
      "pm.upgradeTo": "Upgrade to",
      "pm.lessons": "Lessons",
      "pm.vocab": "Vocabulary",
      "pm.freeApps": "Free Apps",
      "pm.readings": "Readings",
      "pm.lifetimeOnce": "Lifetime Access · One-Time Payment",
      "pm.priceChange": "Prices may change at any time.",
      "pm.dontMiss": "Don't miss your chance at this price.",
      "pm.bonusTitle": "Bonus: 2 Free Apps",
      "pm.bonusText": "Upgrade once, enjoy premium features forever, and get free access to",
      "pm.and": "and",
      "pm.jlptSub": "N5–N1 Exam Simulation",
      "pm.youGet": "What You Get",
      "pm.f1": "50 Complete Lessons",
      "pm.f1b": "— Books I & II of Minna no Nihongo",
      "pm.f2": "Vocabulary + Quiz",
      "pm.f2b": "— all lessons, no limits",
      "pm.f3b": "— flashcards, quizzes & writing practice",
      "pm.f4b": "& advanced grammar practice",
      "pm.f5": "Guided study roadmap",
      "pm.f5b": "— a clear path from basics to exam-ready",
      "pm.f6": "All future content updates",
      "pm.f6b": "— free, no extra cost",
      "pm.scan": "Scan the QRIS below to pay for Premium, total",
      "pm.tapZoom": "Tap to enlarge",
      "pm.amountMatch": "Make sure the amount you pay matches:",
      "pm.chooseMethod": "Choose your preferred payment method — all processed & verified automatically.",
      "pm.phone": "Phone number",
      "pm.phoneReq": "(required for OVO / ShopeePay / QRIS)",
      "pm.phoneErr": "Phone number is required for this channel, e.g. 081234567890",
      "pm.loadingMethods": "Loading payment methods…",
      "pm.redirect": "You will be redirected to a secure payment page for a transaction of",
      "pm.betaA": "Automatic payment is still in",
      "pm.betaB": ". If you've paid but Premium hasn't activated within a few minutes,",
      "pm.betaC": "message us on Instagram (@rawliet.en)",
      "pm.betaD": "— include your invoice no./payment reference so we can help faster.",
      "pm.identity": "Your Member Identity",
      "pm.guestTitle": "You are on the Free Plan",
      "pm.loginToUpgrade": "Sign in to Upgrade",
      "pm.seeBenefits": "See Premium benefits",
      "nav.premium": "Premium",
      "pm.loginFirstToast": "Sign in first to upgrade to Premium",
      "pm.activeTitle": "Premium Active",
      "pm.close": "Close",
      "pm.guestText": "Sign in first to get a Member ID and a smoother upgrade process.",
      "pm.msgPreview": "Message to be sent (in Indonesian)",
      "pm.autoVerify": "Automatic verification & activation — usually active in < 1 minute",
      "pm.later": "Maybe later",
      "pm.verifyTitle": "Payment Verification",
      "pm.verifyBy": "Verified by Admin. Estimated",
      "pm.verifyTime": "5 minutes – 24 hours.",
      "pm.secure": "Secure Payment",
      "pm.officialQris": "Official QRIS",
      "pm.onceOnly": "One-Time Payment",
      "pm.lifetime": "Lifetime Access",
      "pm.noSub": "No Subscription",
      "pm.adminActivation": "Activation is done by an admin after payment confirmation.",
      "pm.autoDev": "Automatic verification is under development.",
      "pm.privacy": "Privacy Policy",
      "pm.terms": "Terms & Conditions",
      "pm.refund": "Refund Policy",
      "pm.contact": "Contact",
      "rm.hiragana.title": "Hiragana",
      "rm.hiragana.desc": "Master the 46 basic Hiragana characters (marked learned, or ≥70% correct over at least 3 quiz tries)",
      "rm.katakana.title": "Katakana",
      "rm.katakana.desc": "Master the 46 basic Katakana characters (marked learned, or ≥70% correct over at least 3 quiz tries)",
      "rm.kotoba_buku1.title": "Vocabulary Book I",
      "rm.kotoba_buku1.desc": "Mark every Lesson 1–25 vocabulary word as learned",
      "rm.bunpou_buku1.title": "Grammar Book I",
      "rm.bunpou_buku1.desc": "Read or practice every grammar section in Lessons 1–25",
      "rm.quiz_buku1.title": "Quiz Book I",
      "rm.quiz_buku1.desc": "Pass the quiz for each lesson 1–25 with ≥70% accuracy (at least 3 questions per lesson)",
      "rm.kotoba_buku2.title": "Vocabulary Book II",
      "rm.kotoba_buku2.desc": "Mark every Lesson 26–50 vocabulary word as learned",
      "rm.bunpou_buku2.title": "Grammar Book II",
      "rm.bunpou_buku2.desc": "Read or practice every grammar section in Lessons 26–50",
      "rm.quiz_buku2.title": "Quiz Book II",
      "rm.quiz_buku2.desc": "Pass the quiz for each lesson 26–50 with ≥70% accuracy (at least 3 questions per lesson)",
      "rm.review_mastery.title": "Review & Mastery",
      "rm.review_mastery.desc": "Long-term memory: 80% of Book I–II vocabulary promoted to the 7-day review interval or higher",
      "rm.jft_simulasi.title": "JFT Basic Simulation",
      "rm.jft_simulasi.desc": "Finish at least 1 JFT-Basic simulation in Exam Simulation — recorded automatically",
      "rm.siap_ssw.title": "JFT / JLPT Preparation",
      "rm.siap_ssw.desc": "Exam practice: 5 finished simulations (JFT/JLPT) with at least 1 pass",
      "rm.mastered": "Already Mastered",
      "rm.openJlpt": "Open Exam Simulation",
      "rm.startLearning": "Start Learning",
      "rm.prereq": "Complete {num} — {title} first",
      "rm.skipped": "Skipped",
      "rm.recommend": "Recommended: finish {num} — {title} first",
      "rm.next": "Next step",
      "rm.go": "Continue",
      "rm.allDone": "All steps complete",
      "rm.allDoneSub": "Keep practicing to keep your memory strong.",
      "rm.done": "Done",
      "rm.prereqToast": "Complete {num} — {title} first!",
      "rm.confirmSkip": "Mark \"{title}\" as completed?",
      "rm.markedDone": "Step marked as completed!",
      "st.studyDays": "Study Days",
      "st.streakNow": "Current Streak",
      "st.day": "day",
      "st.days": "days",
      "st.streakBest": "Best Streak",
      "st.vocabLearned": "Words Memorized",
      "st.bunpouDone": "Grammar Completed",
      "st.quizDone": "Quizzes Completed",
      "st.weekdays": "Sun,Mon,Tue,Wed,Thu,Fri,Sat",
      "st.sessionsWeek": "{n} sessions this week",
      "st.lv0": "Inactive",
      "st.lv1": "Light",
      "st.lv2": "Moderate",
      "st.lv3": "Intense",
      "st.wordsMemorized": "words memorized",
      "lp.lessonN": "Lesson {n}",
      "lp.allDone": "Complete all lessons!",
      "lp.title": "Learning Path",
      "vocab.noMatchFilter": "No vocabulary matches this filter.",
      "bunpou.noNotes": "No grammar notes for this lesson yet.",
      "val.typeJp": "Type the sentence in Japanese (hiragana / katakana / kanji).",
      "val.unavailable": "Grammar checker is not available.",
      "kana.diffTitle": "{n} cards not mastered yet",
      "kana.diffSub": "Review them to make them stick!",
      "search.noResultFor": "No results for \"{q}\"",
      "kotoba.loadingDb": "Loading vocabulary database…",
      "kotoba.noMatch": "No matching words.",
      "kotoba.noCardsMode": "No cards for this mode.",
      "premium.activeToast": "Your Premium is now active!",
      "auth.createAccount": "Create Account",
      "auth.signInBtn": "Sign in",
      "kotoba.availableCount": "{n} words available",
      "ms.completeToast": "Mission complete!",
      "common.prev": "Previous",
      "common.next": "Next",
      "bunpou.exampleCount1": "example sentence",
      "vocab.wordsCount": "{n} words",
      "kotoba.mode.learn": "Study",
      "kotoba.mode.review": "Review",
      "kotoba.mode.favorite": "Favorites",
      "kotoba.mode.random": "Shuffle",
      "profile.signInCta": "Sign in / Sign up",
      "profile.signInCtaSub": "Save your learning progress",
      "profile.achievements": "Achievements",
      "profile.achievementsSub": "{n} of {t} unlocked",
      "lp.nextUp": "Next up",
      "gfy.nextGoal": "Next goal: {d} days",
      "gfy.allGoals": "All streak goals reached!",
      "gfy.streakGoals": "Streak goals",
      "gfy.daysShort": "days",
      "gfy.applyAvatar": "Apply avatar",
      "gfy.lvlGood": "Nice work!",
      "gfy.continue": "Continue",
      "ach.kicker": "Progress",
      "ach.all": "All",
      "lp.continue": "Continue →",
      "lp.reviewNow": "Review →",
      "lp.today": "Today's Goal",
      "lp.todayVal": "Complete 1 quiz + 10 vocabulary",
      "lp.streak": "Study Streak",
      "lp.streakVal": "{n}-day streak",
      "lp.achVal": "{n} achievements unlocked",
      "lp.next": "Next Lesson",
      "lp.needReview": "Needs Review",
      "lp.reviewVal": "{n} difficult words waiting",
      "lvl.goodJob": "Great job! Keep it up!",
      "rm.completedToast": "Completed: {title}!",
      "ms.expReason": "Mission: {title}",
      "ms.daily": "Daily Missions",
      "ms.reset": "Resets in {h}h {m}m",
      "ms.claimed": "Claimed",
      "ms.vocab_10": "Learn 10 new words",
      "ms.quiz_1": "Complete 1 quiz session",
      "ms.flash_5": "Review 5 flashcards",
      "rv.words": "words",
      "rv.hard": "Hard",
      "rv.medium": "Medium",
      "rv.wrong": "{n}× wrong",
      "rv.clearConfirm": "Remove all words from the review queue?",
      "rv.emptyAlert": "Review queue is empty! Take a quiz first.",
      "rm.guide": "Study Guide",
      "rm.titleA": "Learning",
      "rm.titleB": "Roadmap",
      "rm.sub": "Follow it step by step toward Japanese fluency",
      "st.kicker": "Track Record",
      "st.title": "Study Statistics",
      "st.summary": "Summary",
      "st.weekly": "Weekly Activity",
      "st.calendar": "Study Calendar",
      "st.last12": "Activity, Last 12 Weeks",
      "rv.kicker": "Difficult Cards",
      "rv.desc": "Words you need to review again, based on your quiz and flashcard history.",
      "rv.start": "Start Review Session",
      "rv.empty1": "No words to review yet.",
      "rv.empty2": "Words you get wrong in quizzes will show up here.",
      "dash.separateApp": "Now a separate app",
      "dash.nowInJlpt": "Now in the JLPT Simulation app",
      "dash.downloadApp": "Download App →",
      "dash.10counters": "10 Counters",
      "dash.75readings": "75 Readings",
      "dash.greetSuffix": "Happy learning",
      "dash.doneOfTotal": "{done} / {total} done",
      "lp.reviewVal1": "{n} difficult word waiting",
      "lp.achVal1": "{n} achievement unlocked",
      "ui.howMany": "How many questions?",
      "dash.examSimSub": "JLPT N5, N4 & JFT-Basic",
      "settings.premiumRefresh": "Refresh Premium status",
      "settings.premiumRefreshDesc": "Premium not showing? Tap to re-sync from the server",
      "settings.premiumChecking": "Checking…",
      "settings.premiumIsOn": "Premium is active on this account.",
      "settings.premiumIsOff": "This account is not Premium yet. If you already paid, message us on Instagram (@rawliet.en) with the email you paid with.",
      "settings.premiumNeedLogin": "Sign in first with the account you used to pay.",
      "settings.premiumError": "Could not reach the server. Check your connection and try again.",
      "premium.nowActive": "Premium is active. Thank you!",
      "premium.sessionEnded": "Your login session ended. Sign in again with the same account to restore Premium.",
      "settings.nav.label": "Navigation",
      "settings.nav.desc": "Choose the bottom bar or a single Home button you can press & slide",
      "settings.nav.bar": "Bottom bar",
      "settings.nav.fab": "Center button",
      "settings.nav.hint": "Hold the Home button, then slide to a page",
      "settings.ui.label": "Appearance",
      "settings.ui.desc": "Pick a colour theme, or go back to the Classic look",
      "settings.ui.classic": "Classic",
      "settings.ui.c.biru": "Blue",
      "settings.ui.c.hijau": "Green",
      "settings.ui.c.merah": "Red",
      "settings.ui.c.ungu": "Purple",
      "settings.ui.c.abu": "Grey",
      "settings.ui.notice": "A new look is here. Want the old one back, or another colour? Settings › Appearance",
      "dash.examSimMeta": "Timer & auto-scoring",
      "jsu.kicker": "Reference & quiz",
      "dok.kicker": "Reading practice",
      "dok.sub": "Read first (furigana and translation can be switched off), then answer the questions — every answer comes with an explanation.",
      "dash.start": "Start →",
      "ui.nQuestions": "{n} Questions",
      "ui.allQuestions": "All",
      "ui.cancel": "Cancel",
      "ui.qrisZoomHint": "Scan QRIS to pay for Premium Rp29.000 • Tap outside to close",
      "ui.meaningLabel": "MEANING",
      "ui.exampleLabel": "EXAMPLE:",
      "ui.easy": "Easy",
      "ui.medium": "Medium",
      "ui.hard": "Hard",
      "ui.allVocab": "All Vocabulary",
      "ui.allLevels": "All Levels",
      "ui.loadingVocab": "Loading vocabulary...",
      "ui.reminderTime": "Reminder Time",
      "ui.reminderDesc": "Time the notification is sent each day",
      "ui.moreApps": "More Apps",
      "ui.moreAppsDesc": "Make your Japanese learning even more complete with other apps from Rawliet.ID",
      "ui.freeCaps": "FREE",
      "ui.kanaAppDesc": "Focused Hiragana & Katakana practice from scratch",
      "ui.kanjiAppDesc": "Structured Kanji N5–N1 learning & memorization",
      "ui.easyAppDesc": "Smart flashcards — remember, connect, retain",
      "ui.seeAllApps": "See All Rawliet.ID Apps →",
      "ui.newVersion": "A new version is ready to install",
      "ui.overall1": "Overall",
      "ui.overall2": "Progress",
      "ui.grammarBunpou": "Grammar (Bunpou)",
      "ui.practiceRenshu": "Practice (Renshū)",
      "ui.filterPlaceholder": "Filter vocabulary in this lesson...",
      "ui.meaningLabelK": "MEANING",
      "materi.readFmt": "{n}/{t} materials read",
      "materi.practiceFmt": "{n}/{t} exercises completed",
      "kotoba.loadMore": "Show more ({n} more words)",
      "kotoba.upsell": "Access {n} words + full search & flashcards.",
      "kana.m1": "Memorize 10 new cards",
      "kana.m2": "Play the Multiple Choice Quiz once",
      "kana.m3": "Review 5 difficult cards",
      "kana.missionTitle": "Today's Missions",
      "kana.reward": "Reward",
      "kana.claimed": "Claimed",
      "settings.reminder.descOn": "Notification at {t} if you haven't studied",
      "settings.reminder.descOff": "Notification if you haven't studied today",
      "settings.resetConfirm": "Reset all learning progress? This cannot be undone.",
      "settings.resetDone": "Progress has been reset",
      "jsu.perfect": "Perfect!",
      "jsu.good": "Good job!",
      "jsu.keepGoing": "Keep practicing!",
      "jsu.retry": "Try Again",
      "jsu.howRead": "What is the correct reading?",
      "jsu.heroSub": "Japanese counters change depending on the type of object — let's master the 10 most common ones!",
      "jsu.tabRef": "Reference",
      "jsu.tabQuiz": "Quiz",
      "kana.noCards": "No cards for this filter. Try choosing another filter.",
      "kana.tapBack": "← tap to go back",
      "kana.tapRomaji": "tap to see romaji →",
      "kana.markLearned": "○ Mark as Learned",
      "kana.res1": "Amazing! You know them all!",
      "kana.res2": "Great work! Keep practicing!",
      "kana.res3": "Good! Review the ones you missed.",
      "kana.res4": "Keep going! Study the flashcards first.",
      "kana.retry": "Retry",
      "kana.typeRomaji": "Type the romaji...",
      "kana.correct": "Correct!",
      "kana.answerIs": "Answer: ",
      "kana.next": "Next →",
      "kana.check": "Check Answer",
      "kana.cat.basic": "Basic",
      "kana.cat.dakuten": "Dakuten (voiced)",
      "kana.cat.combo": "Combination",
      "kana.resetConfirm": "Reset kana progress?",
      "kanji.set.0": "All · 352 Kanji",
      "kanji.set.1": "Set 1 · N5 Basics 1 (88)",
      "kanji.set.2": "Set 2 · N5 Basics 2 (88)",
      "kanji.set.3": "Set 3 · N4 Advanced 1 (88)",
      "kanji.set.4": "Set 4 · N4 Advanced 2 (88)",
      "kanji.tabList": "List",
      "kanji.tabLearned": "Learned",
      "kanji.tabTest": "Test",
      "kanji.noCards": "No cards.",
      "kanji.ofTotal": "of {n} cards learned",
      "kanji.noneLearned": "No kanji marked as learned yet.",
      "kanji.testTitle": "Kanji Test",
      "kanji.cardsAvail": "{set} · {n} cards available",
      "kanji.mix": "Mixed (Recommended)",
      "kanji.mixSub": "Kanji→Meaning, Meaning→Kanji, Reading→Kanji",
      "kanji.kj2id": "Kanji → Meaning",
      "kanji.kj2idSub": "See the kanji, choose its meaning",
      "kanji.id2kj": "Meaning → Kanji",
      "kanji.id2kjSub": "See the meaning, choose the right kanji",
      "kanji.rd2kj": "Reading → Kanji",
      "kanji.rd2kjSub": "See the hiragana, choose the right kanji",
      "kanji.pickCount": "Choose the number of questions after selecting a mode",
      "kanji.q1": "What does this kanji mean?",
      "kanji.q2": "Choose the right kanji:",
      "kanji.q3": "Choose the kanji for this reading:",
      "kanji.qOf": "Question {i} / {n}",
      "kanji.stop": "✕ Stop",
      "kanji.seeResults": "See Results",
      "kanji.nextQ": "Next Question →",
      "kanji.correctAns": "Correct answer:",
      "kanji.res2": "Good job! Keep practicing!",
      "kanji.res3": "Not bad, review the ones you missed!",
      "kanji.res4": "Study the flashcards first!",
      "kanji.pctCorrect": "{pct}% correct",
      "kanji.missed": "Missed ({n})",
      "kanji.resetConfirm": "Reset all learned-kanji progress for this set?",
      "quiz.min4": "Choose lessons with at least 4 words!",
      "quiz.changeLesson": "← Change Lesson",
      "quiz.qOnly": "Question {i}",
      "quiz.whatMeans": "What does this word mean?",
      "quiz.qOf": "Question {i} / {n}",
      "quiz.res1": "Amazing! Very good!",
      "kd.meaning": "Meaning",
      "kd.example": "Example",
      "kd.flash": "Flashcard for this word",
      "kd.fav": "Add to favorites",
      "kd.faved": "Favorited",
      "kd.learned": "Learned",
      "kd.markLearned": "Mark as learned",
      "quiz.retry": "Try Again",
      "quiz.anotherLesson": "← Choose Another Lesson",
      "renshu.ofWord": "of",
      "renshu.vocabJpTitle": "Vocabulary → Japanese",
      "renshu.isiTitle": "Fill in the Sentence",
      "renshu.drillTitle": "Grammar Drill",
      "renshu.wordIn": "Word in English:",
      "renshu.typeIn": "Type in romaji or kana:",
      "renshu.showHint": "Show Hint",
      "renshu.hideHint": "Hide Hint",
      "renshu.hintJp": "Hint",
      "renshu.correctExcl": "Correct! ",
      "report.title": "Report an Error",
      "report.current": "Current meaning:",
      "report.note": "Describe what is wrong (optional) — e.g. what the meaning should be",
      "report.send": "Send Report",
      "report.thanks": "Thank you!",
      "report.sent": "Your report has been sent to the Admin.",
      "report.close": "Close",
      "pay.verifying": "Verifying payment…",
      "pay.verifyWait": "Please wait a moment, we're checking your payment status.",
      "pay.gotIt": "Okay, Got It",
      "pay.active": "Premium Active!",
      "pay.successBody": "Payment successful and your Premium access is now active. Happy learning!",
      "pay.cancelledTitle": "Transaction Cancelled",
      "pay.cancelledBody": "It looks like you haven't completed the payment, or the transaction has expired. No problem — you can try again anytime.",
      "pay.pendingTitle": "Not Yet Confirmed",
      "pay.pendingBody": "If you've already paid, we'll activate Premium automatically on this page as soon as the confirmation arrives — you can close this window and keep studying while you wait.<br>If you haven't paid yet, just try again from the Upgrade Premium menu. If you've paid but it's still not active after 30 minutes, send us a message on Instagram (@rawliet.en) with the email you paid with.",
      "pay.noMethods": "No active payment methods",
      "pay.txFail": "Failed to create the transaction",
      "gate.grammar": "Grammar for this lesson is available to Premium members.\nUpgrade to access all 50 lessons.",
      "gate.renshu": "Interactive practice for this lesson is available with Premium.\nUpgrade to access all practice modes.",
      "kotoba.unmark": "Mark as not learned",
      "kotoba.mark": "Mark as learned",
      "kotoba.favRemove": "Remove from favorites",
      "kotoba.favAdd": "Add to favorites",
      "kotoba.searchPh": "Search words (Japanese / English / Kana)...",
      "kotoba.noneReview": "You haven't learned any words yet.",
      "kotoba.noneFav": "No favorite words yet. Tap the ★ first!",
      "kotoba.noData": "No vocabulary data.",
      "rem.body": "You haven't studied today — take 5 minutes to keep your streak going.",
      "rem.title": "Time to study!",
      "rem.unsupported": "Not supported on this browser/device",
      "upd.found": "A new version is available",
      "upd.na": "Automatic updates are not available in this browser",
      "upd.latest": "You're on the latest version ✓",
      "renshu.interactive": "Interactive Practice",
      "gate.upgradeBtn": "Upgrade Premium (Full Content Access)",
      "report.fail": "Failed to send the report. Please try again later.",
      "kotoba.allLearnedAlert": "You have memorized all the cards!",
      "settings.notifDenied": "Notification permission was denied or is unavailable. Enable it in your browser/device settings to use daily reminders.",
      "ui.n3AppDesc": "JLPT N3 vocabulary, grammar and kanji in one app",
      "ui.sswDesc": "Tokutei Ginou (SSW) exam preparation",
      "ui.jlptDesc": "JLPT N5–N1 & JFT Basic exam simulation, timer & auto-scoring",
      "settings.resetBtn": "Reset Learning Progress",
      "pm.preparing": "Preparing message...",
      "pm.waBtn": "Upgrade Premium via WhatsApp",
      "pm.payMethods": "Payment Methods",
      "pm.payQris": "QRIS Payment",
      "pm.continuePay": "Continue to Payment",
      "pm.iPaid": "I Have Paid",
      "pm.tabAuto": "Automatic",
      "pm.tabAutoSub": "Premium activates instantly",
      "pm.tabManual": "Manual QRIS",
      "pm.tabManualSub": "Admin confirmation",
      "pm.noteManualT": "Manual QRIS payment",
      "pm.noteManual": "Premium is not activated automatically. After paying, tap \"I Have Paid\" and send the proof to the admin. The admin will activate Premium manually (estimated 5 minutes – 24 hours).",
      "pm.noteAutoT": "Automatic payment",
      "pm.noteAuto": "Premium activates immediately once the payment succeeds, no need to wait for the admin.",
      "pm.pickAbove": "Choose a method above ↑",
      "pm.loginRequired": "Sign-in required",
      "pm.loadFail": "Failed to load payment methods. Try again later or message us on Instagram (@rawliet.en).",
      "pm.startFail": "Failed to start payment: {msg}.\nPlease try again or message us on Instagram (@rawliet.en).",
      "pm.somethingWrong": "something went wrong",
      "gfy.level": "Level",
      "gfy.totalExp": "Total EXP",
      "gfy.streakDays": "Day Streak",
      "gfy.achievements": "Achievements",
      "gfy.freezeOne": "Streak Freeze available",
      "gfy.freezeMany": "Streak Freezes available",
      "gfy.expToLevel": "EXP to Level",
      "gfy.changeAvatar": "Change Avatar",
      "gfy.day1": "Day",
      "gfy.dayN": "Days",
      "gfy.total": "Total",
      "gfy.chooseAvatar": "Choose Avatar",
      "gfy.freezeTip": "Streak Freeze — automatically used if you miss exactly 1 day, so your streak doesn't reset",
      "gfy.achievementsLink": "Achievements →",
      "gfy.freezeUsedTitle": "Streak Freeze Used!",
      "gfy.freezeUsedSub": "Yesterday was covered automatically — your streak is safe.",
      "gfy.streakTitle": "{n}-Day Streak!",
      "gfy.ms3": "Consistency Starts!",
      "gfy.ms7": "A Steady Week!",
      "gfy.ms14": "Two Weeks of Discipline!",
      "gfy.ms30": "One Month Master!",
      "gfy.msLabel3": "Consistent",
      "gfy.msLabel7": "Steady",
      "gfy.msLabel14": "Disciplined",
      "gfy.msLabel30": "Master",
      "gfy.expLesson": "Lesson completed",
      "gfy.expQuiz": "Quiz completed",
      "gfy.expVocab": "Word memorized",
      "gfy.achUnlock": "Achievement Unlocked!",
      "gfy.alreadyUnlocked": "Already unlocked!",
      "gfy.levelUpContinue": "Continue",
      "gfy.lvMsg0": "Nice! Keep learning!",
      "gfy.lvMsg1": "Awesome!",
      "gfy.lvMsg2": "You're getting better!",
      "gfy.lvMsg3": "Unstoppable!",
      "gfy.lvMsg4": "A walking legend!",
      "gfy.lvMsgDefault": "Keep it up!",
      "gfy.avatarTitle": "Choose Avatar",
      "gfy.avatarSub": "Shown on your dashboard & profile",
      "gfy.avatarApply": "Apply Avatar",
      "gfy.avatarUpdated": "Avatar updated!",
      "gfy.avatarUpdatedSub": "Your new look has been applied",
      "ach.title": "Achievements",
      "ach.unlockedSuffix": "unlocked",
      "ach.cat.Pemula": "Beginner",
      "ach.cat.Belajar": "Learning",
      "ach.cat.Konsisten": "Consistency",
      "ach.cat.Skill": "Skill",
      "ach.app_start.name": "Welcome!",
      "ach.app_start.desc": "Open MNN Learning for the first time",
      "ach.vocab_first.name": "First Word",
      "ach.vocab_first.desc": "Memorize your very first word",
      "ach.grammar_first.name": "First Grammar",
      "ach.grammar_first.desc": "Study 1 grammar point",
      "ach.quiz_first.name": "Debut Quiz",
      "ach.quiz_first.desc": "Complete 1 quiz session of any kind",
      "ach.streak_today.name": "Study Today!",
      "ach.streak_today.desc": "Be active for at least 1 day",
      "ach.first_lesson.name": "First Lesson",
      "ach.first_lesson.desc": "Memorize 5 words (start a lesson)",
      "ach.vocab_10.name": "10 Kotoba",
      "ach.vocab_10.desc": "Memorize 10 words",
      "ach.vocab_50.name": "50 Kotoba",
      "ach.vocab_50.desc": "Memorize 50 words",
      "ach.vocab_100.name": "100 Kotoba",
      "ach.vocab_100.desc": "Memorize 100 words",
      "ach.grammar_5.name": "5 Grammar Points",
      "ach.grammar_5.desc": "Study 5 grammar points",
      "ach.grammar_10.name": "10 Grammar Points",
      "ach.grammar_10.desc": "Study 10 grammar points",
      "ach.grammar_25.name": "25 Grammar Points",
      "ach.grammar_25.desc": "Study 25 grammar points",
      "ach.streak_3.name": "3-Day Streak",
      "ach.streak_3.desc": "Study 3 days in a row",
      "ach.streak_7.name": "7-Day Streak",
      "ach.streak_7.desc": "Study 7 days in a row",
      "ach.streak_14.name": "14-Day Streak",
      "ach.streak_14.desc": "Study 14 days in a row",
      "ach.streak_30.name": "30-Day Streak",
      "ach.streak_30.desc": "Study 30 days in a row",
      "ach.quiz_5.name": "5 Quizzes Done",
      "ach.quiz_5.desc": "Complete 5 quiz sessions",
      "ach.quiz_10.name": "10 Quizzes Done",
      "ach.quiz_10.desc": "Complete 10 quiz sessions",
      "ach.quiz_50.name": "50 Quizzes Done",
      "ach.quiz_50.desc": "Complete 50 quiz sessions",
      "ach.accuracy_80.name": "Accuracy Master",
      "ach.accuracy_80.desc": "Reach 80%+ quiz accuracy",
      "ach.level_3.name": "Level 3",
      "ach.level_3.desc": "Reach Level 3",
      "ach.level_5.name": "Level 5",
      "ach.level_5.desc": "Reach Level 5",
    }
  };

  function getLang() {
    if (EDITION === "en") return "en";
    return localStorage.getItem(STORAGE_KEY) || "id";
  }

  function setLang(lang) {
    if (EDITION === "en") lang = "en";
    else localStorage.setItem(STORAGE_KEY, lang);
    applyLanguage(lang);
  }

  function toggleLang() {
    setLang(getLang() === "en" ? "id" : "en");
  }

  function applyLanguage(lang) {
    document.documentElement.setAttribute("data-lang", lang);
    document.documentElement.setAttribute("lang", lang);

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (!el.hasAttribute("data-i18n-orig")) {
        el.setAttribute("data-i18n-orig", el.textContent);
      }
      var en = dict.en[key];
      el.textContent = lang === "en" && en ? en : el.getAttribute("data-i18n-orig");
    });

    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split("|").forEach(function (pair) {
        var parts = pair.split(":");
        var attr = parts[0];
        var key = parts[1];
        var origAttr = "data-i18n-orig-" + attr;
        if (!el.hasAttribute(origAttr)) {
          el.setAttribute(origAttr, el.getAttribute(attr) || "");
        }
        var en = dict.en[key];
        el.setAttribute(attr, lang === "en" && en ? en : el.getAttribute(origAttr));
      });
    });

    // "Pelajaran N" <-> "Lesson N" for static <option> lists & hero label
    document.querySelectorAll("option, .materi-hero-lesson").forEach(function (el) {
      var t = el.textContent, m;
      if (lang === "en" && (m = /^Pelajaran (\d+)$/.exec(t))) el.textContent = "Lesson " + m[1];
      else if (lang !== "en" && (m = /^Lesson (\d+)$/.exec(t))) el.textContent = "Pelajaran " + m[1];
    });

    document.querySelectorAll(".lang-toggle-switch").forEach(function (btn) {
      btn.classList.toggle("on", lang === "en");
    });

    // [ADD] Sinkronkan label bahasa saat ini di row Setelan (pengganti toggle lama)
    var curLabel = document.getElementById("language-current-label");
    if (curLabel) curLabel.textContent = lang === "en" ? "English" : "Indonesia";

    window.dispatchEvent(new CustomEvent("mnn:langchange", { detail: { lang: lang } }));
  }

  // [ADD] Bottom-sheet pemilih bahasa — reuse styling .picker-sheet yang
  // sudah dipakai di seluruh app (Pilih Buku/Pelajaran), biar konsisten
  // sebagai "select bahasa" beneran, bukan toggle on/off.
  var LANGUAGES = [
    { code: "id", label: "Bahasa Indonesia" },
    { code: "en", label: "English" },
  ];

  function renderLanguageSheet() {
    var listEl = document.getElementById("language-sheet-list");
    if (!listEl) return;
    var current = getLang();
    listEl.innerHTML = LANGUAGES.map(function (l) {
      var selected = l.code === current;
      return '<button type="button" class="picker-sheet-item' + (selected ? ' selected' : '') + '"' +
        ' onclick="MNN_I18N.chooseLanguage(\'' + l.code + '\')">' +
        '<span class="picker-sheet-item-radio"></span>' +
        '<span class="picker-sheet-item-label">' + l.label + '</span>' +
        '</button>';
    }).join("");
  }

  function openLanguageSheet() {
    var overlay = document.getElementById("language-sheet-overlay");
    if (!overlay) return;
    renderLanguageSheet();
    overlay.classList.add("open");
  }

  function closeLanguageSheet() {
    var overlay = document.getElementById("language-sheet-overlay");
    if (overlay) overlay.classList.remove("open");
  }

  function chooseLanguage(lang) {
    setLang(lang);
    closeLanguageSheet();
  }

  // exposed for app.js / future use (e.g. dynamic toasts): MNN_I18N.t('key')
  window.MNN_I18N = {
    getLang: getLang,
    locale: function () { return getLang() === "en" ? "en-US" : "id-ID"; },
    setLang: setLang,
    toggleLang: toggleLang,
    openLanguageSheet: openLanguageSheet,
    closeLanguageSheet: closeLanguageSheet,
    chooseLanguage: chooseLanguage,
    applyLanguage: applyLanguage,
    t: function (key) {
      var lang = getLang();
      return lang === "en" && dict.en[key] ? dict.en[key] : null;
    },
  };

  // ---- Content-level helpers (vocab / example sentences / grammar) ----
  // These are for DISPLAY ONLY. Never use them for quiz/answer comparison —
  // that logic must keep comparing against the raw Indonesian fields so
  // scoring stays correct regardless of which language is being shown.
  window.vocabArti = function (v) {
    if (!v) return "";
    return getLang() === "en" && v.arti_en ? v.arti_en : v.arti || "";
  };
  window.vocabEx = function (v) {
    if (!v) return "";
    return getLang() === "en" && v.ex_en ? v.ex_en : v.ex_id || "";
  };
  // Textbook-style notation used in the grammar data (KB / KK / KS ...) → standard English labels (N / V / Adj).
  // Display-only: the data and the grammar validator keep using the original symbols.
  window.convertNotation = function (s) {
    if (!s) return s;
    var J = "\u3040-\u30ff\u4e00-\u9fff";
    return String(s)
      .replace(/\bKTB\b/g, "Dem")
      .replace(/\bKS\s?\u3044/g, "\u3044-Adj")
      .replace(/\bKS\s?\u306a/g, "\u306a-Adj")
      .replace(/\bKS(?![A-Za-z])/g, "Adj")
      .replace(/\bKB(?=[a-z])/g, "N-")
      .replace(/\bKK(?=[a-z])/g, "V-")
      .replace(/\bKB/g, "N")
      .replace(/\bKK/g, "V")
      .replace(new RegExp("(Adj|\\bN[\\d\u2081\u2082\u2083]?|\\bV[\\d]?)(?=[" + J + "])", "g"), "$1 ");
  };

  window.bunpouText = function (b) {
    if (!b) return "";
    return getLang() === "en" && b.p_en ? window.convertNotation(b.p_en) : b.p || "";
  };
  window.lessonTopic = function (l) {
    if (!l) return "";
    return getLang() === "en" && l.topic_en ? window.convertNotation(l.topic_en) : l.topic || "";
  };
  window.lessonTitle = function (l) {
    if (!l) return "";
    if (getLang() === "en") return String(l.title || "").replace(/^Pelajaran\s+/, "Lesson ");
    return l.title || "";
  };

  // Small inline-string translator for dynamically-generated UI text
  // (section headers, button labels, status pills) that live inside
  // template literals in app.js rather than static HTML. Falls back to
  // the Indonesian string passed in if no English entry exists yet.
  window.T = function (key, idFallback) {
    var en = dict.en[key];
    return getLang() === "en" && en ? en : idFallback;
  };

  // T with {placeholder} substitution: TF('k', 'Streak {n} Hari!', {n: 3})
  window.TF = function (key, idFallback, vars) {
    var s = window.T(key, idFallback);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
    return s;
  };


  document.addEventListener("DOMContentLoaded", function () {
    applyLanguage(getLang());
  });
})();
