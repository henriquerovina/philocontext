/**
 * Curated library of major philosophers and their main works.
 *
 * Hand-maintained on purpose: it costs no LLM tokens and cannot invent titles.
 * Years are first publication (or composition for ancient texts, hence "c.").
 * To add a philosopher, append an entry; `aliases` are matched against the
 * author name found in the paper, so include the surname and common variants.
 */
export interface Work {
  title: string;
  year: string;
}

export interface PhilosopherEntry {
  name: string;
  aliases: string[];
  works: Work[];
}

const w = (title: string, year: string): Work => ({ title, year });

export const PHILOSOPHERS: PhilosopherEntry[] = [
  {
    name: 'Plato',
    aliases: ['plato'],
    works: [
      w('Apology', 'c. 399 BCE'),
      w('Meno', 'c. 380 BCE'),
      w('Phaedo', 'c. 360 BCE'),
      w('Symposium', 'c. 385 BCE'),
      w('Republic', 'c. 375 BCE'),
      w('Phaedrus', 'c. 370 BCE'),
      w('Theaetetus', 'c. 369 BCE'),
      w('Timaeus', 'c. 360 BCE'),
    ],
  },
  {
    name: 'Aristotle',
    aliases: ['aristotle'],
    works: [
      w('Categories', '4th c. BCE'),
      w('Physics', '4th c. BCE'),
      w('Metaphysics', '4th c. BCE'),
      w('De Anima', '4th c. BCE'),
      w('Nicomachean Ethics', '4th c. BCE'),
      w('Politics', '4th c. BCE'),
      w('Rhetoric', '4th c. BCE'),
      w('Poetics', '4th c. BCE'),
    ],
  },
  {
    name: 'Confucius',
    aliases: ['confucius', 'kongzi', 'kong fuzi'],
    works: [w('Analects', '5th c. BCE')],
  },
  {
    name: 'Laozi',
    aliases: ['laozi', 'lao tzu', 'lao zi'],
    works: [w('Tao Te Ching', '4th c. BCE')],
  },
  {
    name: 'Epictetus',
    aliases: ['epictetus'],
    works: [w('Discourses', 'c. 108 CE'), w('Enchiridion', 'c. 108 CE')],
  },
  {
    name: 'Seneca',
    aliases: ['seneca'],
    works: [
      w('On the Shortness of Life', 'c. 49 CE'),
      w('Letters to Lucilius', 'c. 65 CE'),
    ],
  },
  {
    name: 'Marcus Aurelius',
    aliases: ['marcus aurelius'],
    works: [w('Meditations', 'c. 170–180 CE')],
  },
  {
    name: 'Plotinus',
    aliases: ['plotinus'],
    works: [w('Enneads', 'c. 270 CE')],
  },
  {
    name: 'Augustine of Hippo',
    aliases: ['augustine', 'saint augustine', 'st augustine', 'augustine of hippo'],
    works: [
      w('On Free Choice of the Will', 'c. 395'),
      w('Confessions', 'c. 400'),
      w('City of God', '426'),
    ],
  },
  {
    name: 'Boethius',
    aliases: ['boethius'],
    works: [w('The Consolation of Philosophy', 'c. 524')],
  },
  {
    name: 'Anselm of Canterbury',
    aliases: ['anselm', 'anselm of canterbury'],
    works: [w('Proslogion', '1078'), w('Monologion', '1076')],
  },
  {
    name: 'Thomas Aquinas',
    aliases: ['thomas aquinas', 'aquinas', 'st thomas aquinas'],
    works: [
      w('On Being and Essence', 'c. 1252'),
      w('Summa Contra Gentiles', '1259–1265'),
      w('Summa Theologiae', '1265–1274'),
    ],
  },
  {
    name: 'Niccolò Machiavelli',
    aliases: ['machiavelli', 'niccolo machiavelli'],
    works: [w('The Prince', '1532'), w('Discourses on Livy', '1531')],
  },
  {
    name: 'Michel de Montaigne',
    aliases: ['montaigne', 'michel de montaigne'],
    works: [w('Essays', '1580')],
  },
  {
    name: 'Francis Bacon',
    aliases: ['francis bacon'],
    works: [w('The Advancement of Learning', '1605'), w('Novum Organum', '1620')],
  },
  {
    name: 'Thomas Hobbes',
    aliases: ['hobbes', 'thomas hobbes'],
    works: [w('De Cive', '1642'), w('Leviathan', '1651')],
  },
  {
    name: 'René Descartes',
    aliases: ['descartes', 'rene descartes'],
    works: [
      w('Discourse on Method', '1637'),
      w('Meditations on First Philosophy', '1641'),
      w('Principles of Philosophy', '1644'),
      w('The Passions of the Soul', '1649'),
    ],
  },
  {
    name: 'Blaise Pascal',
    aliases: ['pascal', 'blaise pascal'],
    works: [w('Pensées', '1670')],
  },
  {
    name: 'Baruch Spinoza',
    aliases: ['spinoza', 'baruch spinoza', 'benedict de spinoza'],
    works: [w('Theological-Political Treatise', '1670'), w('Ethics', '1677')],
  },
  {
    name: 'John Locke',
    aliases: ['john locke', 'locke'],
    works: [
      w('Essay Concerning Human Understanding', '1689'),
      w('Two Treatises of Government', '1689'),
      w('A Letter Concerning Toleration', '1689'),
    ],
  },
  {
    name: 'Gottfried Wilhelm Leibniz',
    aliases: ['leibniz', 'gottfried leibniz', 'gottfried wilhelm leibniz', 'g w leibniz'],
    works: [
      w('Discourse on Metaphysics', '1686'),
      w('Theodicy', '1710'),
      w('Monadology', '1714'),
      w('New Essays on Human Understanding', '1765'),
    ],
  },
  {
    name: 'George Berkeley',
    aliases: ['berkeley', 'george berkeley'],
    works: [
      w('A Treatise Concerning the Principles of Human Knowledge', '1710'),
      w('Three Dialogues between Hylas and Philonous', '1713'),
    ],
  },
  {
    name: 'David Hume',
    aliases: ['hume', 'david hume'],
    works: [
      w('A Treatise of Human Nature', '1739–1740'),
      w('Enquiry Concerning Human Understanding', '1748'),
      w('Enquiry Concerning the Principles of Morals', '1751'),
      w('Dialogues Concerning Natural Religion', '1779'),
    ],
  },
  {
    name: 'Jean-Jacques Rousseau',
    aliases: ['rousseau', 'jean jacques rousseau'],
    works: [
      w('Discourse on Inequality', '1755'),
      w('The Social Contract', '1762'),
      w('Emile', '1762'),
    ],
  },
  {
    name: 'Adam Smith',
    aliases: ['adam smith'],
    works: [
      w('The Theory of Moral Sentiments', '1759'),
      w('The Wealth of Nations', '1776'),
    ],
  },
  {
    name: 'Immanuel Kant',
    aliases: ['kant', 'immanuel kant'],
    works: [
      w('Critique of Pure Reason', '1781'),
      w('Prolegomena to Any Future Metaphysics', '1783'),
      w('Groundwork of the Metaphysics of Morals', '1785'),
      w('Critique of Practical Reason', '1788'),
      w('Critique of the Power of Judgment', '1790'),
      w('Perpetual Peace', '1795'),
    ],
  },
  {
    name: 'Jeremy Bentham',
    aliases: ['bentham', 'jeremy bentham'],
    works: [w('An Introduction to the Principles of Morals and Legislation', '1789')],
  },
  {
    name: 'Mary Wollstonecraft',
    aliases: ['wollstonecraft', 'mary wollstonecraft'],
    works: [w('A Vindication of the Rights of Woman', '1792')],
  },
  {
    name: 'G. W. F. Hegel',
    aliases: ['hegel', 'g w f hegel', 'georg wilhelm friedrich hegel', 'georg hegel'],
    works: [
      w('Phenomenology of Spirit', '1807'),
      w('Science of Logic', '1812–1816'),
      w('Elements of the Philosophy of Right', '1820'),
    ],
  },
  {
    name: 'Arthur Schopenhauer',
    aliases: ['schopenhauer', 'arthur schopenhauer'],
    works: [w('The World as Will and Representation', '1818')],
  },
  {
    name: 'Søren Kierkegaard',
    aliases: ['kierkegaard', 'soren kierkegaard'],
    works: [
      w('Either/Or', '1843'),
      w('Fear and Trembling', '1843'),
      w('The Concept of Anxiety', '1844'),
      w('The Sickness Unto Death', '1849'),
    ],
  },
  {
    name: 'John Stuart Mill',
    aliases: ['john stuart mill', 'j s mill', 'js mill'],
    works: [
      w('A System of Logic', '1843'),
      w('On Liberty', '1859'),
      w('Utilitarianism', '1863'),
      w('The Subjection of Women', '1869'),
    ],
  },
  {
    name: 'Karl Marx',
    aliases: ['karl marx', 'marx'],
    works: [
      w('Economic and Philosophic Manuscripts', '1844'),
      w('The Communist Manifesto', '1848'),
      w('Capital, Volume I', '1867'),
    ],
  },
  {
    name: 'Friedrich Nietzsche',
    aliases: ['nietzsche', 'friedrich nietzsche'],
    works: [
      w('The Birth of Tragedy', '1872'),
      w('Thus Spoke Zarathustra', '1883–1885'),
      w('Beyond Good and Evil', '1886'),
      w('On the Genealogy of Morality', '1887'),
      w('Twilight of the Idols', '1889'),
    ],
  },
  {
    name: 'Gottlob Frege',
    aliases: ['frege', 'gottlob frege'],
    works: [
      w('Begriffsschrift', '1879'),
      w('The Foundations of Arithmetic', '1884'),
      w('Basic Laws of Arithmetic', '1893'),
    ],
  },
  {
    name: 'William James',
    aliases: ['william james'],
    works: [
      w('The Principles of Psychology', '1890'),
      w('The Varieties of Religious Experience', '1902'),
      w('Pragmatism', '1907'),
    ],
  },
  {
    name: 'Edmund Husserl',
    aliases: ['husserl', 'edmund husserl'],
    works: [
      w('Logical Investigations', '1900–1901'),
      w('Ideas I', '1913'),
      w('Cartesian Meditations', '1931'),
    ],
  },
  {
    name: 'Bertrand Russell',
    aliases: ['bertrand russell', 'russell'],
    works: [
      w('The Principles of Mathematics', '1903'),
      w('The Problems of Philosophy', '1912'),
      w('Introduction to Mathematical Philosophy', '1919'),
      w('A History of Western Philosophy', '1945'),
    ],
  },
  {
    name: 'John Dewey',
    aliases: ['john dewey', 'dewey'],
    works: [
      w('Democracy and Education', '1916'),
      w('Experience and Nature', '1925'),
      w('Art as Experience', '1934'),
    ],
  },
  {
    name: 'Ludwig Wittgenstein',
    aliases: ['wittgenstein', 'ludwig wittgenstein'],
    works: [
      w('Tractatus Logico-Philosophicus', '1921'),
      w('Philosophical Investigations', '1953'),
    ],
  },
  {
    name: 'Martin Heidegger',
    aliases: ['heidegger', 'martin heidegger'],
    works: [
      w('Being and Time', '1927'),
      w('Introduction to Metaphysics', '1953'),
      w('The Question Concerning Technology', '1954'),
    ],
  },
  {
    name: 'Karl Popper',
    aliases: ['popper', 'karl popper'],
    works: [
      w('The Logic of Scientific Discovery', '1934'),
      w('The Open Society and Its Enemies', '1945'),
    ],
  },
  {
    name: 'A. J. Ayer',
    aliases: ['a j ayer', 'ayer', 'alfred ayer'],
    works: [w('Language, Truth and Logic', '1936')],
  },
  {
    name: 'Jean-Paul Sartre',
    aliases: ['sartre', 'jean paul sartre'],
    works: [
      w('Nausea', '1938'),
      w('Being and Nothingness', '1943'),
      w('Existentialism Is a Humanism', '1946'),
      w('Critique of Dialectical Reason', '1960'),
    ],
  },
  {
    name: 'Albert Camus',
    aliases: ['camus', 'albert camus'],
    works: [
      w('The Myth of Sisyphus', '1942'),
      w('The Stranger', '1942'),
      w('The Rebel', '1951'),
    ],
  },
  {
    name: 'Maurice Merleau-Ponty',
    aliases: ['merleau ponty', 'maurice merleau ponty'],
    works: [w('Phenomenology of Perception', '1945')],
  },
  {
    name: 'Simone de Beauvoir',
    aliases: ['beauvoir', 'simone de beauvoir'],
    works: [w('The Ethics of Ambiguity', '1947'), w('The Second Sex', '1949')],
  },
  {
    name: 'Hannah Arendt',
    aliases: ['arendt', 'hannah arendt'],
    works: [
      w('The Origins of Totalitarianism', '1951'),
      w('The Human Condition', '1958'),
      w('Eichmann in Jerusalem', '1963'),
      w('On Revolution', '1963'),
    ],
  },
  {
    name: 'W. V. O. Quine',
    aliases: ['quine', 'w v quine', 'w v o quine', 'willard van orman quine'],
    works: [w('From a Logical Point of View', '1953'), w('Word and Object', '1960')],
  },
  {
    name: 'Thomas Kuhn',
    aliases: ['thomas kuhn', 'kuhn'],
    works: [w('The Structure of Scientific Revolutions', '1962')],
  },
  {
    name: 'Michel Foucault',
    aliases: ['foucault', 'michel foucault'],
    works: [
      w('Madness and Civilization', '1961'),
      w('The Order of Things', '1966'),
      w('Discipline and Punish', '1975'),
      w('The History of Sexuality, Volume 1', '1976'),
    ],
  },
  {
    name: 'John Rawls',
    aliases: ['john rawls', 'rawls'],
    works: [
      w('A Theory of Justice', '1971'),
      w('Political Liberalism', '1993'),
      w('The Law of Peoples', '1999'),
    ],
  },
  {
    name: 'Peter Singer',
    aliases: ['peter singer'],
    works: [w('Animal Liberation', '1975'), w('Practical Ethics', '1979')],
  },
  {
    name: 'Thomas Nagel',
    aliases: ['thomas nagel'],
    works: [
      w('Mortal Questions', '1979'),
      w('The View from Nowhere', '1986'),
      w('Mind and Cosmos', '2012'),
    ],
  },
];

/** Lowercase, strip accents and punctuation, collapse spaces: "René Descartes" -> "rene descartes". */
export function normalizeName(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** The curated entry for an author as written in a paper, or null if we don't have them. */
export function findPhilosopher(author: string): PhilosopherEntry | null {
  const haystack = ` ${normalizeName(author)} `;
  let best: { entry: PhilosopherEntry; length: number } | null = null;
  for (const entry of PHILOSOPHERS) {
    for (const alias of entry.aliases) {
      if (haystack.includes(` ${alias} `) && (!best || alias.length > best.length)) {
        best = { entry, length: alias.length };
      }
    }
  }
  return best?.entry ?? null;
}

/** True when `work` (from the paper) names the same book as `title` from the library. */
export function isSameWork(work: string, title: string): boolean {
  const a = normalizeName(work);
  const b = normalizeName(title);
  if (a.length < 4 || b.length < 4) return false;
  return a.includes(b) || b.includes(a);
}
