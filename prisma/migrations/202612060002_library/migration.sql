CREATE TABLE "JourneyResource" (
  url TEXT PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL, position INTEGER NOT NULL
);

INSERT INTO "JourneyResource" (position,title,url,category) VALUES
(1,'British Council IELTS Ready','https://takeielts.britishcouncil.org/prepare/ielts-ready','Exam preparation'),
(2,'IELTS Official','https://ielts.org/','Exam information'),
(3,'IDP IELTS','https://ielts.idp.com/prepare','Exam preparation'),
(4,'IELTS Liz','https://ieltsliz.com/','Lessons'),
(5,'IELTS Advantage','https://www.ieltsadvantage.com/','Lessons'),
(6,'Mini IELTS','https://mini-ielts.com/','Practice'),
(7,'Cambridge Write & Improve','https://writeandimprove.com/','Writing'),
(8,'BBC Learning English','https://www.bbc.co.uk/learningenglish/','English learning'),
(9,'Cambridge Dictionary','https://dictionary.cambridge.org/','Vocabulary'),
(10,'YouGlish','https://youglish.com/','Pronunciation');