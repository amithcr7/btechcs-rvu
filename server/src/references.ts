// Text Books and Reference Books extracted verbatim from the syllabus PDFs.
// Legal links only, verified 2026-12-24: publisher page, author-official free
// PDF, or library catalogue/borrow record. No pirated PDF sites. Books with
// no verified legal link have no link; the UI says "Search in college library".
export type RefBook = { title: string; link?: string; linkType?: "Free PDF" | "Publisher" | "Library" };
export const REFERENCES: Record<string, { textBooks: RefBook[]; referenceBooks: RefBook[]; note?: string }> = {
  "linear-algebra": {
    "textBooks": [
      {
        "title": "D. Poole, Linear Algebra - A Modern Introduction 4th Edn, Cengage Learning India (2018), ISBN-13 978-8131530245.",
        "link": "https://www.cengage.uk/c/linear-algebra-a-modern-introduction-4e-poole/9781285463247/",
        "linkType": "Publisher"
      },
      {
        "title": "Gilbert Strang, Introduction to Linear Algebra (5th Edn), Wellesley-Cambridge, (2021), ISBN-13 978-1733146654.",
        "link": "https://www.wellesleycambridge.com/books/introduction-to-linear-algebra-5th-edition",
        "linkType": "Publisher"
      }
    ],
    "referenceBooks": [
      {
        "title": "Schaum’s outline Linear Algebra, 6 Edn; ISBN-978-126-0011-456 (2018).",
        "link": "https://www.mheducation.com/highered/mhp/product/schaum-s-outline-linear-algebra-sixth-edition.html",
        "linkType": "Publisher"
      },
      {
        "title": "Introduction to Applied Linear Algebra, Stephen Boyd, Cambridge University Press (2018) [link: https://web.stanford.edu/~boyd/vmls/vmls.pdf], ISBN 978-1-316-51896-0.",
        "link": "https://web.stanford.edu/~boyd/vmls/vmls.pdf",
        "linkType": "Free PDF"
      },
      {
        "title": "Linear Algebra and its Application (5th Edn), Lay, Lay, McDonald, Pearson, (2016), ISBN 978-0-321-98238-4.",
        "link": "https://www.pearson.com/en-gb/subject-catalog/p/linear-algebra-and-its-applications-global-edition/P200000008842",
        "linkType": "Publisher"
      },
      {
        "title": "Linear Algebra for Computational Sciences and Engineering, Ferrante Neri, Springer (2019), ISBN 978-3-030-21321-3.",
        "link": "https://link.springer.com/book/10.1007/978-3-030-21321-3",
        "linkType": "Publisher"
      },
      {
        "title": "Erwin Kreyszig, Advanced Engineering Mathematics, 9th Edition, John Wiley & Sons, 2006, ISBN 9780471728979.",
        "link": "https://www.wiley.com/en-us/Advanced+Engineering+Mathematics,+10th+Edition-p-9781119446842",
        "linkType": "Publisher"
      }
    ]
  },
  "data-structures": {
    "textBooks": [
      {
        "title": "E. Horowitz and S. Sahni, Fundamentals of Data Structures in C, 2nd ed. Hyderabad, India: Universities Press, 2014, ISBN: 978-8173716058.",
        "link": "https://www.orientblackswan.com/details?obsin=1194",
        "linkType": "Publisher"
      },
      {
        "title": "R. F. Gilberg and B. A. Forouzan, Data Structures: A Pseudocode Approach with C, 2nd ed. New Delhi, India: Cengage Learning India Pvt. Ltd., 2014, ISBN: 978-8131503140.",
        "link": "https://www.cengage.co.in/book-list/print/data-structures-a-pseudocode-approach-with-c-qr",
        "linkType": "Publisher"
      },
      {
        "title": "Reema Thareja, Data Structures using C, 3rd Edition (2023), Oxford University Press – ISBN: 978-9354977190",
        "link": "https://india.oup.com/online_resource/data-structures-using-c/",
        "linkType": "Publisher"
      }
    ],
    "referenceBooks": [
      {
        "title": "J.-P. Tremblay and P. G. Sorenson, An Introduction to Data Structures with Applications, 2nd ed. New Delhi, India: McGraw Hill, 2013.",
        "link": "https://openlibrary.org/books/OL5207785M/An_introduction_to_data_structures_with_applications",
        "linkType": "Library"
      },
      {
        "title": "A. M. Tenenbaum, Data Structures Using C, New Delhi, India: PHI Learning, 1989."
      }
    ]
  },
  "dbms": {
    "textBooks": [
      {
        "title": "A. Silberschatz, H. F. Korth, and S. Sudarshan, Database System Concepts, 7th ed. New York, NY, USA: McGraw-Hill, 2019, ISBN: 978-9390727506.",
        "link": "https://www.mheducation.co.in/database-system-concepts-9789390727506-india",
        "linkType": "Publisher"
      },
      {
        "title": "R. Elmasri and S. B. Navathe, Fundamentals of Database Systems, 7th ed. New Delhi, India: Pearson, 2016, ISBN: 978-9332582705.",
        "link": "https://www.pearson.com/en-us/subject-catalog/p/fundamentals-of-database-systems/P200000003546?view=educator",
        "linkType": "Publisher"
      }
    ],
    "referenceBooks": [
      {
        "title": "R. Ramakrishnan and J. Gehrke, Database Management Systems, 3rd ed. New York, NY, USA: McGraw-Hill, 2002, ISBN: 978-0072465631.",
        "link": "https://highered.mheducation.com/sites/0072465638/information_center_view0/",
        "linkType": "Publisher"
      }
    ]
  },
  "operating-systems": {
    "textBooks": [
      {
        "title": "Silberschatz, Galvin, Gagne, Operating System Concepts, John Wiley and Sons, 10th edition, 2023, ISBN: 935746056X",
        "link": "https://bcs.wiley.com/he-bcs/Books?action=index&bcsId=11227&itemId=1119320917",
        "linkType": "Publisher"
      },
      {
        "title": "William Stallings, Operating Systems –Internals and Design Principles, 9/E, Pearson Publications, March 2017, ISBN: 0134670957",
        "link": "https://www.pearson.com/en-ca/subject-catalog/p/operating-systems-internals-and-design-principles/P200000003349?view=educator",
        "linkType": "Publisher"
      },
      {
        "title": "Richard Petersen, Linux: The Complete Reference, Sixth Edition, Tata McGraw-Hill Publishing Company Limited, New Delhi, 6th Edition 2008, ISBN: 007149247X",
        "link": "https://www.mheducation.co.in/linux-the-complete-reference-9780070222946-india",
        "linkType": "Publisher"
      }
    ],
    "referenceBooks": [
      {
        "title": "Andrew S. Tanenbaum and Herbert Bos, Modern Operating Systems, 4th Edition, Pearson Publisher, 2015, ISBN-13: 978-0-13-359162-0",
        "link": "https://www.pearson.com/en-gb/subject-catalog/p/modern-operating-systems-global-edition/P200000005537?view=educator",
        "linkType": "Publisher"
      },
      {
        "title": "Michael Kerrisk, The Linux Programming Interface, Publisher: William Pollock, First Editions 2010, ISBN-13: 978-1593272203",
        "link": "https://nostarch.com/linuxprogramming.htm",
        "linkType": "Publisher"
      }
    ]
  },
  "digital-circuits": {
    "textBooks": [
      {
        "title": "M. Morris Mano, Digital Logic and Computer Design, Pearson Education, 2022, ISBN: 978-0132145107.",
        "link": "https://pearsoned.co.in/web/books/9789332542525_Digital-Logic-and-Computer-Design_M-Morris-Mano.aspx",
        "linkType": "Publisher"
      },
      {
        "title": "Thomas L Floyd, Digital Fundamentals, Pearson, 11th Edition, 2015, ISBN: 978-0132737968.",
        "link": "https://www.pearson.com/en-us/subject-catalog/p/digital-fundamentals/P200000001044/9780137506309",
        "linkType": "Publisher"
      },
      {
        "title": "Muhammad Ali Mazidi, The 8051 Microcontroller and Embedded Systems: Using Assembly and C, Pearson, 2nd Edition, 2006, ISBN: 978-0131194021.",
        "link": "https://www.pearsoned.co.in/web/books/9788131710265_The-8051-Microcontroller-and-Embedded-Systems-Using-Assembly-and-C_Muhammad-Ali-Mazidi.aspx",
        "linkType": "Publisher"
      }
    ],
    "referenceBooks": [
      {
        "title": "John F. Wakerly, Digital Design: Principles and Practices, Pearson Education, 4th edition, 2005, ISBN: 978-0131863897.",
        "link": "https://www.pearson.com/en-us/subject-catalog/p/digital-design-principles-and-practices/P200000003417/9780137518791",
        "linkType": "Publisher"
      },
      {
        "title": "Charles H. Roth Jr., Larry L. Kinney, Fundamentals of Logic Design, Cengage Learning, 7th edition, 2013, ISBN: 978-1133628477.",
        "link": "https://www.cengage.com/c/fundamentals-of-logic-design-7e-roth-jr-kinney/9781133628477",
        "linkType": "Publisher"
      },
      {
        "title": "R. P. Jain, Modern Digital Electronics, McGraw Hill Education (India), 4th edition, 2010, ISBN: 978-0070682955.",
        "link": "https://www.mheducation.co.in/modern-digital-electronics-9789355321770-india",
        "linkType": "Publisher"
      }
    ]
  },
  "entrepreneurial-mindset": {
    "textBooks": [
      {
        "title": "The Lean Startup: How Today’s Entrepreneurs Use Continuous Innovation to Create Radically Successful Businesses by Eric Ries, Crown Business (2011), ISBN: 978-0307887894, 1st Ed.",
        "link": "https://www.penguinrandomhouse.com/books/210088/the-lean-startup-by-eric-ries/",
        "linkType": "Publisher"
      },
      {
        "title": "Start with Why: How Great Leaders Inspire Everyone to Take Action by Simon Sinek, Portfolio ,2009, ISBN: 978-1591846444, 1st Ed.",
        "link": "https://www.penguinrandomhouse.com/books/304046/start-with-why-15th-anniversary-edition-by-simon-sinek/",
        "linkType": "Publisher"
      }
    ],
    "referenceBooks": [
      {
        "title": "Freakonomics: A Rogue Economist Explores the Hidden Side of Everything by Steven D. Levitt and Stephen J. Dubner, William Morrow (2005), ISBN: 978-0060731335, 1st Ed.",
        "link": "https://www.harpercollins.com/products/freakonomics-rev-ed-steven-d-levittstephen-j-dubner",
        "linkType": "Publisher"
      },
      {
        "title": "Disciplined Entrepreneurship: 24 Steps to a Successful Startup by Bill Aulet, Wiley (2013), ISBN: 978-1118692288, 1st Ed.",
        "link": "https://newsroom.wiley.com/press-releases/press-release-details/2013/Entrepreneurship-Can-Be-Taught-in-24-Steps/default.aspx",
        "linkType": "Publisher"
      }
    ]
  },
  "engineering-explorations": {
    "textBooks": [
      {
        "title": "Engineering Drawing by N.D. Bhatt. 53rd Edition. Charotar Publishing House. ISBN-10: 9385039270, 2014",
        "link": "https://cphbooks.com/Engineering-Drawing-By-N.-D.-Bhatt/catalogue/IFKvVb48amcZ/Du26tZul",
        "linkType": "Publisher"
      },
      {
        "title": "Additive Manufacturing: Materials, Processes, Quantifications, and Applications by Kun Zhou. 1st Edition. CRC Press. ISBN-10: 1138333448, 2018"
      }
    ],
    "referenceBooks": [
      {
        "title": "Engineering Graphics with AutoCAD by James D. Bethune. 1st Edition. Pearson Education. ISBN-10: 0134251648. 2019",
        "link": "https://www.pearson.com/en-us/subject-catalog/p/engineering-graphics-with-autocad-2023/P200000007260/9780137929993",
        "linkType": "Publisher"
      },
      {
        "title": "Additive Manufacturing Technologies: 3D Printing, Rapid Prototyping, and Direct Digital Manufacturing by Ian Gibson, David W. Rosen, and Brent Stucker. 2nd Edition. Springer. ISBN-10: 1493921134, 2015",
        "link": "https://link.springer.com/book/10.1007/978-3-030-56127-7",
        "linkType": "Publisher"
      }
    ]
  },
  "exploring-science": {
    "textBooks": [
      {
        "title": "P. C. Deshmukh, Quantum Mechanics: Formalism, Methodologies, and Applications. Cambridge, U.K.: Cambridge University Press, 2023. ISBN: 978-1316512258.",
        "link": "https://assets.cambridge.org/97810094/46556/frontmatter/9781009446556_frontmatter.pdf",
        "linkType": "Publisher"
      },
      {
        "title": "S. Roy, Environmental Science (AICTE Prescribed Textbook). New Delhi, India: Khanna Book Publishing Co. Pvt. Ltd., 2021. ISBN: 978-9391505653.",
        "link": "https://khannabooks.com/index.php/product/environmental-science-english/download-pdf",
        "linkType": "Publisher"
      },
      {
        "title": "S. O. Pillai, Solid State Physics. New Delhi, India: New Age International (P) Ltd., 2015. ISBN: 978-8122436976.",
        "link": "https://newagepublishers.com/servlet/nagetbiblio?bno=001084",
        "linkType": "Publisher"
      }
    ],
    "referenceBooks": [
      {
        "title": "D. A. Neamen, Semiconductor Physics and Devices. New York, NY, USA: McGraw-Hill, 2017. ISBN: 978-0071070102.",
        "link": "https://www.mheducation.com/highered/product/Semiconductor-Physics-And-Devices-Neamen.html",
        "linkType": "Publisher"
      },
      {
        "title": "B. D. Cullity, Elements of X-Ray Diffraction. Noida, India: Pearson Education India, 2014. ISBN: 978-9332535169",
        "link": "https://www.pearson.com/en-gb/subject-catalog/p/elements-of-x-ray-diffraction-pearson-new-international-edition/P200000004006/9781292040547",
        "linkType": "Publisher"
      },
      {
        "title": "A. Nouailhat, An Introduction to Nanoscience and Nanotechnology. Hoboken, NJ, USA: Wiley, 2008. ISBN: 978-1848210073.",
        "link": "https://www.wiley-vch.de/de/fachgebiete/ingenieurwesen/nanotechnologie-10nt/nanomaterialien-10nt1/an-introduction-to-nanoscience-and-nanotechnology-978-1-84821-007-3",
        "linkType": "Publisher"
      },
      {
        "title": "A. Beiser, Concepts of Modern Physics. New York, NY, USA: McGraw-Hill, 1981. ISBN: 978-0072448481",
        "link": "https://searchworks.stanford.edu/view/5490794",
        "linkType": "Library"
      },
      {
        "title": "National Academies of Sciences, Engineering, and Medicine, Reproducibility and Replicability in Science. Washington, DC, USA: National Academies Press, 2019. ISBN: 978-0309486163.",
        "link": "https://nap.nationalacademies.org/read/25303/chapter/4",
        "linkType": "Free PDF"
      },
      {
        "title": "V. Singh, Textbook of Environment and Ecology. Singapore: Springer Nature Singapore, 2024. ISBN: 978-981-99-8845-7.",
        "link": "https://link.springer.com/book/10.1007/978-981-99-8846-4?error=cookies_not_supported&code=3f7ee770-e5ff-42ff-99a0-6b5401486825",
        "linkType": "Publisher"
      }
    ]
  },
  "constitution-ethics": {
    "textBooks": [
      {
        "title": "D. D. Basu, Introduction to the Constitution of India, 27th ed. Haryana, India: LexisNexis, 2024.",
        "link": "https://opac.sfit.co.in/cgi-bin/koha/opac-MARCdetail.pl?biblionumber=22472",
        "linkType": "Library"
      }
    ],
    "referenceBooks": [
      {
        "title": "Publications Division, Government of India, Ethics in Governance: Innovations and Issues. New Delhi, India: Publications Division."
      },
      {
        "title": "A. K. Thiruvengadam, The Constitution of India: A Contextual Analysis. Oxford, U.K.: Hart Publishing.",
        "link": "https://www.bloomsbury.com/in/constitution-of-india-9781849468695/",
        "linkType": "Publisher"
      },
      {
        "title": "S. Choudhry, M. Khosla, and P. B. Mehta, The Oxford Handbook of the Indian Constitution. Oxford, U.K.: Oxford Univ. Press, 2016.",
        "link": "https://india.oup.com/product/the-oxford-handbook-of-the-indian-constitution-9780198787334/",
        "linkType": "Publisher"
      },
      {
        "title": "R. S. Naagarazan, Professional Ethics and Human Values. New Delhi, India: New Age International Publishers.",
        "link": "https://newagepublishers.com/servlet/nagetbiblio?bno=001314",
        "linkType": "Publisher"
      },
      {
        "title": "N. Hasnain, Indian Society and Culture: Continuity and Change. New Delhi, India: Jawahar Publishers.",
        "link": "https://opac.uohyd.ac.in/search/query;jsessionid=D1FA69F92F3ABF21D7380769C47FF73C?match_1=PHRASE&field_1=a&term_1=Nadeem+Hasnain++&theme=hcu",
        "linkType": "Library"
      }
    ]
  },
  "yoga-wellbeing": {
    "textBooks": [
      {
        "title": "Iyengar, B. K. S. (2019). Light on yoga. HarperCollins Publishers. ISBN 978-0007107001",
        "link": "https://www.harpercollins.com/products/light-on-yoga-the-definitive-guide-to-yoga-practice-b-k-s-iyengar?utm_content=Facebook_UA&utm_source=facebook&variant=41021175037986",
        "linkType": "Publisher"
      },
      {
        "title": "Iyengar, B. K. S. (2013). Light on pranayama. HarperCollins Publishers. ISBN 978-8172235413",
        "link": "https://harpercollins.co.uk/products/light-on-pranayama-the-definitive-guide-to-the-art-of-breathing-bks-iyengar?variant=32610596749390",
        "linkType": "Publisher"
      },
      {
        "title": "Saraswathi, S. S. (2002). Asana pranayama mudra bandha (12th ed.). Yoga Publications Trust, Bihar School of Yoga. ISBN 978-81-86336-14-4",
        "link": "https://libserv.iitk.ac.in/cgi-bin/koha/opac-MARCdetail.pl?biblionumber=566478",
        "linkType": "Library"
      },
      {
        "title": "Saraswathi, S. S. (2001). Yoga nidra (6th ed.). Yoga Publications Trust. ISBN 978-8185787121",
        "link": "http://libserv.iitk.ac.in/cgi-bin/koha/opac-shelves.pl?op=view&shelfnumber=1411&sortfield=title&direction=desc",
        "linkType": "Library"
      }
    ],
    "referenceBooks": [
      {
        "title": "Feuerstein, G. (2012). The yoga tradition: Its history, literature, philosophy and practice.SCB Distributors; Motilal Banarsidass Publishers. ISBN 978-8120819238",
        "link": "https://www.mlbd.in/products/the-yoga-tradition-its-history-literature-philosophy-and-practice-georg-feuerstein-ken-wilber-9788120819238-8120819233",
        "linkType": "Publisher"
      }
    ]
  }
};
