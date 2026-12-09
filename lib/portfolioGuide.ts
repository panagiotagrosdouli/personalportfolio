// Deterministic local retrieval; no remote language model or personal data transfer.
export const topics=[
 {title:"Curriculum vitae",terms:["cv","resume","curriculum","βιογραφ","δεξιοτητ","skills"],body:"The CV includes the five-year Integrated MEng, diploma thesis, industry experience, technical skills and contact links. Download the PDF or use Print / Save as PDF for a portable copy.",href:"/cv"},
 {title:"Education",terms:["education","degree","university","duth","studies","σπουδ","πανεπιστ","πτυχ"],body:"Panagiota completed a five-year Integrated MEng in Electrical and Computer Engineering at Democritus University of Thrace in 2026.",href:"/about"},
 {title:"Diploma thesis",terms:["thesis","safecrossai","forecast","prediction","pedestrian","διπλωματ","προβλεψ"],body:"The diploma thesis is titled Trajectory Prediction of Vulnerable Road Users at Smart Intersections for Road Safety and Autonomous Driving Applications. It uses the IMPTC dataset for pedestrian, cyclist, scooter and motorcycle trajectory forecasting. The public page contains a short overview.",href:"/projects/diploma-thesis"},
 {title:"Campus introduction",terms:["slam","lidar","mapping","map","turtlebot","χαρτ","ρομποτ"],body:"The introduction uses the mapped DUTH ECE footprint and simulated aerial range observations, followed by local courtyard SLAM. It is not a standalone project or physical robot experiment.",href:"/"},
 {title:"Industry experience",terms:["intern","ozzie","experience","industry","yolo","segmentation","πρακτικ","εργασ"],body:"In July–August 2025, Panagiota interned at OZZIE Robotics, working on dataset preparation, annotation, training and evaluation of a YOLO-based semantic segmentation model.",href:"/about"},
 {title:"Research interests",terms:["research lab","laboratory","benchmark","experiment","εργαστηρι","πειραμ","ερευνητικ"],body:"The Research page presents the diploma thesis and proposed future research directions.",href:"/research"},
 {title:"Computer vision",terms:["computer vision","semantic segmentation","οραση"],body:"During her 2025 internship at OZZIE Robotics, Panagiota worked on dataset preparation, annotation, training and evaluation of a YOLO-based semantic segmentation model for an autonomous delivery robot.",href:"/about"},
 {title:"About Panagiota",terms:["panagiota","about you","who is","about me","ποια","παναγιωτα"],body:"Panagiota Grosdouli is an Electrical and Computer Engineer with an Integrated MEng from Democritus University of Thrace (2026). Her portfolio focuses on robotics, computer vision and intelligent autonomous systems.",href:"/about"},
 {title:"Contact",terms:["contact","email","hire","collaborat","επικοινων"],body:"The contact page contains the available professional contact options.",href:"/contact"}
] as const;
type PortfolioTopic=(typeof topics)[number];
const normalize=(value:string)=>value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu,"").trim();
const tokens=(value:string)=>normalize(value).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const aliases:Partial<Record<PortfolioTopic["title"],readonly string[]>>={
 "Curriculum vitae":["technical skills","download resume","pdf","βιογραφικο","δεξιοτητες"],
 "Education":["meng","graduate","graduation","σχολη","αποφοιτησε","ημμυ","δπθ","spoudes"],
 "Diploma thesis":["trajectory","trajectories","vulnerable road users","imptc","cyclist","scooter","τροχι","πεζ","diplomatiki"],
 "Campus introduction":["drone","quadcopter","aerial","occupancy","odometry","sensor fusion","campus","simulation","ekf","icp","αισθητηρ","προσομοι"],
 "Industry experience":["internship","annotation","training","delivery robot","work experience","praktiki"],
 "Research interests":["research","future work","research direction","future research","ερευνα","μελλοντικ"],
 "Computer vision":["vision","segmentation","object detection","υπολογιστικη οραση","κατατμησ"],
 "About Panagiota":["your creator","your owner","about her","engineer","μηχανικ"],
 "Contact":["linkedin","get in touch","recruit","job","email address","epikoinonia","συνεργασ"]
};
export function retrievePortfolioTopic(query:string){
 const words=tokens(query),joined=" "+words.join(" ")+" ";
 const ranked=topics.map(topic=>{
  const terms=[...new Set([...topic.terms,...(aliases[topic.title]??[])].map(normalize))];
  const score=terms.reduce((sum,term)=>{
   const greek=/[\u0370-\u03ff]/u.test(term),phrase=term.includes(" ");
   const hit=phrase?joined.includes(" "+term+" "):words.some(word=>word===term||(greek&&term.length>=4&&word.startsWith(term)));
   return sum+(hit?(phrase?4:term.length<=3?3:2):0);
  },0);
  return {topic,score};
 }).sort((a,b)=>b.score-a.score);
 return ranked[0]?.score?ranked[0].topic:null;
}
export function resolveGuideQuestion(query:string,previous:PortfolioTopic|null=null){
 const q=normalize(query);
 if(/\b(source code|script|scripts|github|repository|code)\b|κωδικ|αποθετηρ/u.test(q))return {kind:"code" as const,topic:retrievePortfolioTopic(query)??previous};
 if(/^(hi|hello|hey|good morning|γεια|γεια σου|καλησπερα|καλημερα)[!.? ]*$/u.test(q))return {kind:"greeting" as const,topic:null};
 if(/^(who are you|what are you|ποιος εισαι|ποια εισαι|τι εισαι)[!.? ]*$/u.test(q))return {kind:"identity" as const,topic:null};
 if(previous&&/^(tell me more|more details|more|how does it work|how|why|details|περισσοτερα|πως λειτουργει|πως|γιατι|λεπτομερειες)[!.? ]*$/u.test(q))return {kind:"detail" as const,topic:previous};
 const topic=retrievePortfolioTopic(query);
 return {kind:topic?"topic" as const:"unknown" as const,topic};
}

export type GuideLanguage="en"|"el";
const greek:Record<(typeof topics)[number]["title"],{title:string;body:string}>={
 "Curriculum vitae":{title:"Βιογραφικό",body:"Το CV περιλαμβάνει το πενταετές Integrated MEng, τη διπλωματική, την επαγγελματική εμπειρία και τις τεχνικές δεξιότητες. Μπορείς να το κατεβάσεις σε PDF."},
 "Education":{title:"Σπουδές",body:"Η Παναγιώτα ολοκλήρωσε το πενταετές Integrated MEng Ηλεκτρολόγων Μηχανικών και Μηχανικών Υπολογιστών στο Δημοκρίτειο Πανεπιστήμιο Θράκης το 2026."},
 "Diploma thesis":{title:"Διπλωματική εργασία",body:"Η διπλωματική εξετάζει την πρόβλεψη τροχιών ευάλωτων χρηστών του οδικού δικτύου σε έξυπνες διασταυρώσεις, με το σύνολο δεδομένων IMPTC για πεζούς, ποδηλάτες, χρήστες σκούτερ και μοτοσικλετιστές."},
 "Campus introduction":{title:"Εισαγωγή στη σχολή",body:"Η εισαγωγή χρησιμοποιεί το χαρτογραφημένο περίγραμμα ΗΜΜΥ του ΔΠΘ και συνθετικές εναέριες παρατηρήσεις, πριν από το τοπικό SLAM της αυλής. Δεν αποτελεί αυτόνομο project ή πείραμα σε πραγματικό ρομπότ."},
 "Industry experience":{title:"Επαγγελματική εμπειρία",body:"Τον Ιούλιο–Αύγουστο 2025 η Παναγιώτα έκανε πρακτική στην OZZIE Robotics, με προετοιμασία δεδομένων, επισημείωση, εκπαίδευση και αξιολόγηση μοντέλου σημασιολογικής κατάτμησης βασισμένου σε YOLO."},
 "Research interests":{title:"Ερευνητικά ενδιαφέροντα",body:"Η σελίδα Research παρουσιάζει τη διπλωματική εργασία και προτεινόμενες μελλοντικές ερευνητικές κατευθύνσεις."},
 "Computer vision":{title:"Υπολογιστική όραση",body:"Κατά την πρακτική της στην OZZIE Robotics το 2025, η Παναγιώτα ασχολήθηκε με την προετοιμασία δεδομένων, την επισημείωση, την εκπαίδευση και την αξιολόγηση μοντέλου σημασιολογικής κατάτμησης βασισμένου σε YOLO για αυτόνομο ρομπότ διανομών."},
 "About Panagiota":{title:"Η Παναγιώτα",body:"Η Παναγιώτα Γροσδούλη είναι Ηλεκτρολόγος Μηχανικός και Μηχανικός Υπολογιστών, με Integrated MEng από το Δημοκρίτειο Πανεπιστήμιο Θράκης (2026). Ασχολείται με ρομποτική, υπολογιστική όραση και ευφυή αυτόνομα συστήματα."},
 "Contact":{title:"Επικοινωνία",body:"Στη σελίδα επικοινωνίας βρίσκονται οι διαθέσιμοι τρόποι επαγγελματικής επικοινωνίας."}
};
export function localizedTopic(topic:(typeof topics)[number],language:GuideLanguage){
 return {href:topic.href,...(language==="el"?greek[topic.title]:{title:topic.title,body:topic.body})};
}
export const quickGuideTopics=["About Panagiota","Diploma thesis","Industry experience","Research interests","Computer vision","Curriculum vitae","Contact"] as const;

const extra:Record<PortfolioTopic["title"],{en:string;el:string}>={
 "Curriculum vitae":{en:"You can review education, technical skills and industry experience together on the CV page.",el:"Στο CV θα βρεις συγκεντρωτικά σπουδές, τεχνικές δεξιότητες και επαγγελματική εμπειρία."},
 "Education":{en:"The five-year Integrated MEng was completed in 2026 at DUTH in Xanthi.",el:"Το πενταετές Integrated MEng ολοκληρώθηκε το 2026 στο ΔΠΘ στην Ξάνθη."},
 "Diploma thesis":{en:"The central task is forecasting future positions of vulnerable road users at intersections. The public overview explains the motivation and dataset; I do not have verified numerical results to report.",el:"Το βασικό πρόβλημα είναι η πρόβλεψη μελλοντικών θέσεων ευάλωτων χρηστών σε διασταυρώσεις. Η δημόσια περίληψη εξηγεί τον σκοπό και τα δεδομένα, χωρίς επαληθευμένα αριθμητικά αποτελέσματα."},
 "Campus introduction":{en:"After the simulated aerial survey, the ground robot combines wheel odometry, a simulated gyroscope and LiDAR scan matching to estimate its pose and build a local occupancy map. The scene uses an OpenStreetMap footprint, not measured hardware data.",el:"Μετά την προσομοιωμένη εναέρια αποτύπωση, το επίγειο ρομπότ συνδυάζει οδομετρία τροχών, προσομοιωμένο γυροσκόπιο και αντιστοίχιση σαρώσεων LiDAR για εκτίμηση θέσης και δημιουργία χάρτη κατάληψης. Το περίγραμμα προέρχεται από OpenStreetMap, όχι από πραγματικές μετρήσεις του ρομπότ."},
 "Industry experience":{en:"The internship covered the machine-learning workflow from dataset annotation to training and evaluation. The About page provides the documented experience.",el:"Η πρακτική κάλυψε τη διαδικασία μηχανικής μάθησης από την επισημείωση δεδομένων έως την εκπαίδευση και αξιολόγηση."},
 "Research interests":{en:"The Research page distinguishes the diploma thesis from proposed future research directions.",el:"Η σελίδα Research διαχωρίζει τη διπλωματική από τις προτεινόμενες μελλοντικές ερευνητικές κατευθύνσεις."},
 "Computer vision":{en:"Semantic segmentation assigns a semantic class to each image pixel. This was the task addressed during the documented internship.",el:"Η σημασιολογική κατάτμηση αντιστοιχίζει μια σημασιολογική κλάση σε κάθε εικονοστοιχείο. Αυτό ήταν το αντικείμενο της καταγεγραμμένης πρακτικής."},
 "About Panagiota":{en:"Explore the About page for her education and professional experience, or the Research page for her research interests.",el:"Στη σελίδα About θα βρεις τις σπουδές και την εμπειρία της, ενώ στη Research τα ερευνητικά ενδιαφέροντά της."},
 "Contact":{en:"Use the professional channels listed on the Contact page.",el:"Χρησιμοποίησε τους επαγγελματικούς τρόπους επικοινωνίας στη σελίδα Contact."}
};
export function guideDetail(topic:PortfolioTopic,language:GuideLanguage){return extra[topic.title][language];}
