// Deterministic local retrieval; no remote language model or personal data transfer.
export const topics=[
 {title:"Curriculum vitae",terms:["cv","resume","curriculum","βιογραφ","δεξιοτητ","skills"],body:"The CV includes the five-year Integrated MEng, diploma thesis, industry experience, technical skills and contact links. Download the PDF or use Print / Save as PDF for a portable copy.",href:"/cv"},
 {title:"Education",terms:["education","degree","university","duth","studies","σπουδ","πανεπιστ","πτυχ"],body:"Panagiota completed a five-year Integrated MEng in Electrical and Computer Engineering at Democritus University of Thrace in 2026.",href:"/about"},
 {title:"Diploma thesis",terms:["thesis","safecrossai","forecast","prediction","pedestrian","διπλωματ","προβλεψ"],body:"The diploma thesis is titled Trajectory Prediction of Vulnerable Road Users at Smart Intersections for Road Safety and Autonomous Driving Applications. It uses the IMPTC dataset for pedestrian, cyclist, scooter and motorcycle trajectory forecasting. The public page contains a short overview.",href:"/projects/diploma-thesis"},
 {title:"SLAM simulator",terms:["slam","lidar","mapping","map","turtlebot","χαρτ","ρομποτ"],body:"The interactive browser simulation estimates pose from noisy odometry and range measurements and builds an occupancy grid. Engineering details expose diagnostic comparisons. It is not a physical robot experiment.",href:"/"},
 {title:"Industry experience",terms:["intern","ozzie","experience","industry","yolo","segmentation","πρακτικ","εργασ"],body:"In July–August 2025, Panagiota interned at OZZIE Robotics, working on dataset preparation, annotation, training and evaluation of a YOLO-based semantic segmentation model.",href:"/about"},
 {title:"Research laboratory",terms:["research lab","laboratory","benchmark","experiment","εργαστηρι","πειραμ","ερευνητικ"],body:"The Robotics Lab includes synthetic aerial perception, SLAM and three-seed numerical comparisons with raw odometry. These are browser experiments, not physical measurements.",href:"/research#robotics-lab"},
 {title:"Computer vision",terms:["computer vision","object detection","image processing","vision demo","οραση","εικονα"],body:"The vision playground demonstrates image processing and on-demand pretrained object detection. It is separate from the internship segmentation model.",href:"/projects#vision-title"},
 {title:"About Panagiota",terms:["panagiota","about you","who is","about me","ποια","παναγιωτα"],body:"Panagiota Grosdouli is an Electrical and Computer Engineer with an Integrated MEng from Democritus University of Thrace (2026). Her portfolio focuses on robotics, computer vision and intelligent autonomous systems.",href:"/about"},
 {title:"Contact",terms:["contact","email","hire","collaborat","επικοινων"],body:"The contact page contains the available professional contact options.",href:"/contact"}
] as const;
export function retrievePortfolioTopic(query:string){
 const normalized=query.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu,"");
 const words=normalized.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
 const ranked=topics.map(topic=>({topic,score:topic.terms.reduce((sum,term)=>sum+((term.length<=3?words.includes(term):normalized.includes(term))?1:0),0)})).sort((a,b)=>b.score-a.score);
 return ranked[0]?.score?ranked[0].topic:null;
}

export type GuideLanguage="en"|"el";
const greek:Record<(typeof topics)[number]["title"],{title:string;body:string}>={
 "Curriculum vitae":{title:"Βιογραφικό",body:"Το CV περιλαμβάνει το πενταετές Integrated MEng, τη διπλωματική, την επαγγελματική εμπειρία και τις τεχνικές δεξιότητες. Μπορείς να το κατεβάσεις σε PDF."},
 "Education":{title:"Σπουδές",body:"Η Παναγιώτα ολοκλήρωσε το πενταετές Integrated MEng Ηλεκτρολόγων Μηχανικών και Μηχανικών Υπολογιστών στο Δημοκρίτειο Πανεπιστήμιο Θράκης το 2026."},
 "Diploma thesis":{title:"Διπλωματική εργασία",body:"Η διπλωματική εξετάζει την πρόβλεψη τροχιών ευάλωτων χρηστών του οδικού δικτύου σε έξυπνες διασταυρώσεις, με το σύνολο δεδομένων IMPTC για πεζούς, ποδηλάτες, χρήστες σκούτερ και μοτοσικλετιστές."},
 "SLAM simulator":{title:"Προσομοίωση SLAM",body:"Η συνθετική προσομοίωση εκτιμά τη θέση από θορυβώδη οδομετρία και μετρήσεις απόστασης και κατασκευάζει χάρτη πληρότητας. Δεν αποτελεί πείραμα σε πραγματικό ρομπότ."},
 "Industry experience":{title:"Επαγγελματική εμπειρία",body:"Τον Ιούλιο–Αύγουστο 2025 η Παναγιώτα έκανε πρακτική στην OZZIE Robotics, με προετοιμασία δεδομένων, επισημείωση, εκπαίδευση και αξιολόγηση μοντέλου σημασιολογικής κατάτμησης βασισμένου σε YOLO."},
 "Research laboratory":{title:"Ερευνητικό εργαστήριο",body:"Το Robotics Lab περιλαμβάνει συνθετική εναέρια αντίληψη, SLAM και αριθμητικές συγκρίσεις τριών seeds με την ακατέργαστη οδομετρία. Δεν είναι φυσικά πειράματα."},
 "Computer vision":{title:"Υπολογιστική όραση",body:"Το Vision Playground παρουσιάζει επεξεργασία εικόνων και ανίχνευση αντικειμένων με προεκπαιδευμένο μοντέλο. Είναι ανεξάρτητο από το μοντέλο της πρακτικής."},
 "About Panagiota":{title:"Η Παναγιώτα",body:"Η Παναγιώτα Γροσδούλη είναι Ηλεκτρολόγος Μηχανικός και Μηχανικός Υπολογιστών, με Integrated MEng από το Δημοκρίτειο Πανεπιστήμιο Θράκης (2026). Ασχολείται με ρομποτική, υπολογιστική όραση και ευφυή αυτόνομα συστήματα."},
 "Contact":{title:"Επικοινωνία",body:"Στη σελίδα επικοινωνίας βρίσκονται οι διαθέσιμοι τρόποι επαγγελματικής επικοινωνίας."}
};
export function localizedTopic(topic:(typeof topics)[number],language:GuideLanguage){
 return {href:topic.href,...(language==="el"?greek[topic.title]:{title:topic.title,body:topic.body})};
}
export const quickGuideTopics=["About Panagiota","Diploma thesis","Industry experience","Research laboratory","Computer vision","Curriculum vitae","Contact"] as const;
