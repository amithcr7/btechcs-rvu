// Text Books and Reference Books extracted verbatim from the syllabus PDFs
// ("Text Books" / "Reference Books and Resources" sections). Online-resource
// links listed under "Reference Books and Resources" are not books and are
// omitted here.

export const REFERENCES: Record<
  string,
  { textBooks: string[]; referenceBooks: string[]; note?: string }
> = {
  "linear-algebra": {
    textBooks: [
      "D. Poole, Linear Algebra - A Modern Introduction 4th Edn, Cengage Learning India (2018), ISBN-13 978-8131530245.",
      "Gilbert Strang, Introduction to Linear Algebra (5th Edn), Wellesley-Cambridge, (2021), ISBN-13 978-1733146654.",
    ],
    referenceBooks: [
      "Schaum’s outline Linear Algebra, 6 Edn; ISBN-978-126-0011-456 (2018).",
      "Introduction to Applied Linear Algebra, Stephen Boyd, Cambridge University Press (2018) [link: https://web.stanford.edu/~boyd/vmls/vmls.pdf], ISBN 978-1-316-51896-0.",
      "Linear Algebra and its Application (5th Edn), Lay, Lay, McDonald, Pearson, (2016), ISBN 978-0-321-98238-4.",
      "Linear Algebra for Computational Sciences and Engineering, Ferrante Neri, Springer (2019), ISBN 978-3-030-21321-3.",
      "Erwin Kreyszig, Advanced Engineering Mathematics, 9th Edition, John Wiley & Sons, 2006, ISBN 9780471728979.",
    ],
  },
  "data-structures": {
    textBooks: [
      "E. Horowitz and S. Sahni, Fundamentals of Data Structures in C, 2nd ed. Hyderabad, India: Universities Press, 2014, ISBN: 978-8173716058.",
      "R. F. Gilberg and B. A. Forouzan, Data Structures: A Pseudocode Approach with C, 2nd ed. New Delhi, India: Cengage Learning India Pvt. Ltd., 2014, ISBN: 978-8131503140.",
      "Reema Thareja, Data Structures using C, 3rd Edition (2023), Oxford University Press – ISBN: 978-9354977190",
    ],
    referenceBooks: [
      "J.-P. Tremblay and P. G. Sorenson, An Introduction to Data Structures with Applications, 2nd ed. New Delhi, India: McGraw Hill, 2013.",
      "A. M. Tenenbaum, Data Structures Using C, New Delhi, India: PHI Learning, 1989.",
    ],
  },
  dbms: {
    textBooks: [
      "A. Silberschatz, H. F. Korth, and S. Sudarshan, Database System Concepts, 7th ed. New York, NY, USA: McGraw-Hill, 2019, ISBN: 978-9390727506.",
      "R. Elmasri and S. B. Navathe, Fundamentals of Database Systems, 7th ed. New Delhi, India: Pearson, 2016, ISBN: 978-9332582705.",
    ],
    referenceBooks: [
      "R. Ramakrishnan and J. Gehrke, Database Management Systems, 3rd ed. New York, NY, USA: McGraw-Hill, 2002, ISBN: 978-0072465631.",
    ],
  },
  "operating-systems": {
    textBooks: [
      "Silberschatz, Galvin, Gagne, Operating System Concepts, John Wiley and Sons, 10th edition, 2023, ISBN: 935746056X",
      "William Stallings, Operating Systems –Internals and Design Principles, 9/E, Pearson Publications, March 2017, ISBN: 0134670957",
      "Richard Petersen, Linux: The Complete Reference, Sixth Edition, Tata McGraw-Hill Publishing Company Limited, New Delhi, 6th Edition 2008, ISBN: 007149247X",
    ],
    referenceBooks: [
      "Andrew S. Tanenbaum and Herbert Bos, Modern Operating Systems, 4th Edition, Pearson Publisher, 2015, ISBN-13: 978-0-13-359162-0",
      "Michael Kerrisk, The Linux Programming Interface, Publisher: William Pollock, First Editions 2010, ISBN-13: 978-1593272203",
    ],
  },
  "digital-circuits": {
    textBooks: [
      "M. Morris Mano, Digital Logic and Computer Design, Pearson Education, 2022, ISBN: 978-0132145107.",
      "Thomas L Floyd, Digital Fundamentals, Pearson, 11th Edition, 2015, ISBN: 978-0132737968.",
      "Muhammad Ali Mazidi, The 8051 Microcontroller and Embedded Systems: Using Assembly and C, Pearson, 2nd Edition, 2006, ISBN: 978-0131194021.",
    ],
    referenceBooks: [
      "John F. Wakerly, Digital Design: Principles and Practices, Pearson Education, 4th edition, 2005, ISBN: 978-0131863897.",
      "Charles H. Roth Jr., Larry L. Kinney, Fundamentals of Logic Design, Cengage Learning, 7th edition, 2013, ISBN: 978-1133628477.",
      "R. P. Jain, Modern Digital Electronics, McGraw Hill Education (India), 4th edition, 2010, ISBN: 978-0070682955.",
    ],
  },
  "entrepreneurial-mindset": {
    textBooks: [
      "The Lean Startup: How Today’s Entrepreneurs Use Continuous Innovation to Create Radically Successful Businesses by Eric Ries, Crown Business (2011), ISBN: 978-0307887894, 1st Ed.",
      "Start with Why: How Great Leaders Inspire Everyone to Take Action by Simon Sinek, Portfolio ,2009, ISBN: 978-1591846444, 1st Ed.",
    ],
    referenceBooks: [
      "Freakonomics: A Rogue Economist Explores the Hidden Side of Everything by Steven D. Levitt and Stephen J. Dubner, William Morrow (2005), ISBN: 978-0060731335, 1st Ed.",
      "Disciplined Entrepreneurship: 24 Steps to a Successful Startup by Bill Aulet, Wiley (2013), ISBN: 978-1118692288, 1st Ed.",
    ],
  },
  "engineering-explorations": {
    textBooks: [
      "Engineering Drawing by N.D. Bhatt. 53rd Edition. Charotar Publishing House. ISBN-10: 9385039270, 2014",
      "Additive Manufacturing: Materials, Processes, Quantifications, and Applications by Kun Zhou. 1st Edition. CRC Press. ISBN-10: 1138333448, 2018",
    ],
    referenceBooks: [
      "Engineering Graphics with AutoCAD by James D. Bethune. 1st Edition. Pearson Education. ISBN-10: 0134251648. 2019",
      "Additive Manufacturing Technologies: 3D Printing, Rapid Prototyping, and Direct Digital Manufacturing by Ian Gibson, David W. Rosen, and Brent Stucker. 2nd Edition. Springer. ISBN-10: 1493921134, 2015",
    ],
  },
  "exploring-science": {
    textBooks: [
      "P. C. Deshmukh, Quantum Mechanics: Formalism, Methodologies, and Applications. Cambridge, U.K.: Cambridge University Press, 2023. ISBN: 978-1316512258.",
      "S. Roy, Environmental Science (AICTE Prescribed Textbook). New Delhi, India: Khanna Book Publishing Co. Pvt. Ltd., 2021. ISBN: 978-9391505653.",
      "S. O. Pillai, Solid State Physics. New Delhi, India: New Age International (P) Ltd., 2015. ISBN: 978-8122436976.",
    ],
    referenceBooks: [
      "D. A. Neamen, Semiconductor Physics and Devices. New York, NY, USA: McGraw-Hill, 2017. ISBN: 978-0071070102.",
      "B. D. Cullity, Elements of X-Ray Diffraction. Noida, India: Pearson Education India, 2014. ISBN: 978-9332535169",
      "A. Nouailhat, An Introduction to Nanoscience and Nanotechnology. Hoboken, NJ, USA: Wiley, 2008. ISBN: 978-1848210073.",
      "A. Beiser, Concepts of Modern Physics. New York, NY, USA: McGraw-Hill, 1981. ISBN: 978-0072448481",
      "National Academies of Sciences, Engineering, and Medicine, Reproducibility and Replicability in Science. Washington, DC, USA: National Academies Press, 2019. ISBN: 978-0309486163.",
      "V. Singh, Textbook of Environment and Ecology. Singapore: Springer Nature Singapore, 2024. ISBN: 978-981-99-8845-7.",
    ],
  },
  "constitution-ethics": {
    textBooks: [
      "D. D. Basu, Introduction to the Constitution of India, 27th ed. Haryana, India: LexisNexis, 2024.",
    ],
    referenceBooks: [
      "Publications Division, Government of India, Ethics in Governance: Innovations and Issues. New Delhi, India: Publications Division.",
      "A. K. Thiruvengadam, The Constitution of India: A Contextual Analysis. Oxford, U.K.: Hart Publishing.",
      "S. Choudhry, M. Khosla, and P. B. Mehta, The Oxford Handbook of the Indian Constitution. Oxford, U.K.: Oxford Univ. Press, 2016.",
      "R. S. Naagarazan, Professional Ethics and Human Values. New Delhi, India: New Age International Publishers.",
      "N. Hasnain, Indian Society and Culture: Continuity and Change. New Delhi, India: Jawahar Publishers.",
    ],
  },
  "yoga-wellbeing": {
    textBooks: [
      "Iyengar, B. K. S. (2019). Light on yoga. HarperCollins Publishers. ISBN 978-0007107001",
      "Iyengar, B. K. S. (2013). Light on pranayama. HarperCollins Publishers. ISBN 978-8172235413",
      "Saraswathi, S. S. (2002). Asana pranayama mudra bandha (12th ed.). Yoga Publications Trust, Bihar School of Yoga. ISBN 978-81-86336-14-4",
      "Saraswathi, S. S. (2001). Yoga nidra (6th ed.). Yoga Publications Trust. ISBN 978-8185787121",
    ],
    referenceBooks: [
      "Feuerstein, G. (2012). The yoga tradition: Its history, literature, philosophy and practice.SCB Distributors; Motilal Banarsidass Publishers. ISBN 978-8120819238",
    ],
  },
};
