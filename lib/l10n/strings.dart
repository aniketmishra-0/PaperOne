/// Lightweight Hindi / English UI string helper for instant EN ↔ हिं switching.
class AppStrings {
  const AppStrings(this.isHindi);
  final bool isHindi;

  static AppStrings of(bool isHindi) => AppStrings(isHindi);

  String get navHome => isHindi ? 'होम' : 'Home';
  String get navBatches => isHindi ? 'बैच' : 'Batches';
  String get navTests => isHindi ? 'टेस्ट' : 'Tests';
  String get navPractice => isHindi ? 'अभ्यास' : 'Practice';
  String get navProfile => isHindi ? 'प्रोफ़ाइल' : 'Profile';

  String greeting(String name) => isHindi ? 'नमस्ते, $name' : 'Hello, $name';
  String get continueLearning => isHindi ? 'पढ़ाई जारी रखें' : 'CONTINUE LEARNING';
  String get resume => isHindi ? 'जारी रखें' : 'Resume';
  String get focus => isHindi ? 'फ़ोकस' : 'Focus';
  String get todaysMissions => isHindi ? 'आज के लक्ष्य' : "Today's Missions";
  String get liveAndUpcoming => isHindi ? 'आगामी लाइव क्लास' : 'Live Classes · Coming Soon';
  String get seeAll => isHindi ? 'सभी देखें' : 'See all';
  String get allIndiaLiveTest => isHindi ? 'ऑल इंडिया मॉक टेस्ट' : 'All India Mock Test';
  String get allTests => isHindi ? 'सभी टेस्ट' : 'All tests';
  String get recommendedBatches => isHindi ? 'सुझाए गए बैच' : 'Recommended Batches';
  String get explore => isHindi ? 'खोजें' : 'Explore';

  String get batchesTitle => isHindi ? 'बैच' : 'Batches';
  String get batchesSubtitle => isHindi ? 'स्ट्रक्चर्ड बैच, DPP और नोट्स (लाइव जल्द आ रहा है)' : 'Structured cohorts, DPPs & notes (Live coming soon)';
  String get testsTitle => isHindi ? 'टेस्ट सीरीज़' : 'Test Series';
  String get examReadiness => isHindi ? 'परीक्षा तैयारी' : 'Exam Readiness';
  String get practiceTitle => isHindi ? 'अभ्यास' : 'Practice';
  String get practiceSubtitle => isHindi ? 'फ़ॉर्मूला कार्ड, गलतियाँ और मेंटर डाउट्स' : 'Formula cards, mistakes & mentor doubts';
  String get profileTitle => isHindi ? 'प्रोफ़ाइल' : 'Profile';
  String get studyTools => isHindi ? 'स्टडी टूल्स' : 'Study Tools';
  String get upcomingLabel => isHindi ? 'जल्द आ रहा है' : 'Upcoming';

  String get menuTitle => isHindi ? 'PaperOne मेन्यू' : 'PaperOne Menu';
  String get menuSubtitle => isHindi ? 'क्विक कंट्रोल और स्टडी हब' : 'Quick controls & study hub';
  String get appearance => isHindi ? 'थीम' : 'APPEARANCE';
  String get targetCohort => isHindi ? 'लक्ष्य परीक्षा' : 'TARGET COHORT';
  String get studyHub => isHindi ? 'स्टडी हब' : 'STUDY HUB';
  String get preferences => isHindi ? 'सेटिंग्स' : 'PREFERENCES';
  String get signOut => isHindi ? 'साइन आउट करें' : 'Sign Out';
  String get language => isHindi ? 'भाषा' : 'Language';
  String get haptics => isHindi ? 'हैप्टिक फ़ीडबैक' : 'Haptic Feedback';
  String get reminders => isHindi ? 'स्टडी रिमाइंडर' : 'Study Reminders';
}
