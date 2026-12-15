// Languages: Piston runtime, starter program, SEO text and the words that match books.
'use strict';

const LANGS = [
  {
    id: 'python',
    pkg: 'python',
    name: 'Python',
    piston: { language: 'python', version: '3.12.0', file: 'main.py' },
    label: 'Python 3.12',
    seconds: 10,
    bookWords: ['python', 'software testing'],
    starter: `# Online Python compiler by CodeKitab
# Type your input in the Input box before you press Run.

name = input("What is your name? ")
print(f"Namaste, {name}! Welcome to CodeKitab.")

marks = [78, 92, 65, 88]
print("Average marks:", sum(marks) / len(marks))
`,
    defaultStdin: 'Riya',
    faq: [
      ['How do I use input() here?', 'Type every value your program asks for in the Input box, one per line, before you press Run.'],
      ['Which Python version is this?', 'Python 3.12, the same version used in most colleges and placement tests today.'],
      ['Can I use numpy, pandas or scikit-learn?', 'Yes. numpy, pandas, scipy, scikit-learn, matplotlib and seaborn are installed. Charts from plt.show() appear right in the output.'],
      ['How long can my program run?', 'Up to 10 seconds and 512 MB of memory per run, which is enough for practice datasets and small machine learning models.'],
    ],
  },
  {
    id: 'c',
    pkg: 'gcc',
    name: 'C',
    piston: { language: 'c', version: '10.2.0', file: 'main' },
    label: 'C (GCC 10.2)',
    bookWords: [' c ', 'c programming', 'c language', 'c++', 'operating system'],
    starter: `// Online C compiler by CodeKitab
#include <stdio.h>

int main() {
    int n;
    printf("Enter a number: ");
    scanf("%d", &n);
    printf("\\nSquare of %d is %d\\n", n, n * n);
    return 0;
}
`,
    defaultStdin: '7',
    faq: [
      ['How do I give input to scanf?', 'Type the values in the Input box before you press Run, separated by spaces or new lines.'],
      ['Which compiler is used?', 'GCC 10.2, the same compiler most Indian universities use in labs.'],
      ['Why does my program stop after 3 seconds?', 'Each run gets up to 3 seconds so the compiler stays fast for everyone. A program that runs longer usually has an infinite loop.'],
    ],
  },
  {
    id: 'cpp',
    pkg: 'gcc',
    name: 'C++',
    piston: { language: 'c++', version: '10.2.0', file: 'main' },
    label: 'C++ (GCC 10.2)',
    bookWords: ['c++', 'cpp'],
    starter: `// Online C++ compiler by CodeKitab
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> marks = {78, 92, 65, 88};
    int total = 0;
    for (int m : marks) total += m;
    cout << "Average marks: " << total / (double)marks.size() << endl;
    return 0;
}
`,
    faq: [
      ['Which C++ standard is supported?', 'GCC 10.2 with C++17 features, enough for any course or competitive programming practice.'],
      ['How do I read input with cin?', 'Type the values in the Input box before you press Run.'],
      ['Is STL available?', 'Yes, vector, map, set, algorithm and the rest of the standard library all work.'],
    ],
  },
  {
    id: 'java',
    pkg: 'java',
    name: 'Java',
    piston: { language: 'java', version: '15.0.2', file: 'Main.java' },
    label: 'Java 15',
    bookWords: [' java '],
    starter: `// Online Java compiler by CodeKitab
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("Enter your name: ");
        String name = sc.nextLine();
        System.out.println("\\nHello, " + name + "! Keep coding.");
    }
}
`,
    defaultStdin: 'Riya',
    faq: [
      ['What should my class be called?', 'Any name works, but keep main() in the first class of the file.'],
      ['How do I use Scanner?', 'Type the values your program reads in the Input box before you press Run.'],
      ['Which Java version is this?', 'Java 15, which supports everything taught in college courses, including records and text blocks.'],
    ],
  },
  {
    id: 'javascript',
    pkg: 'node',
    name: 'JavaScript',
    piston: { language: 'javascript', version: '20.11.1', file: 'main.js' },
    label: 'JavaScript (Node 20)',
    bookWords: ['javascript', 'typescript', 'react', 'node', 'full-stack', 'html', 'css', 'web development'],
    starter: `// Online JavaScript compiler by CodeKitab (Node.js 20)
const books = ["Python", "Java", "C++", "JavaScript"];

books.forEach((b, i) => console.log(\`\${i + 1}. \${b} for Indian Students\`));

const total = books.length * 499;
console.log("Total:", "₹" + total);
`,
    faq: [
      ['Does this run in Node.js or the browser?', 'Node.js 20, so console.log works but document and window do not.'],
      ['Can I read input?', 'Yes, read it from process.stdin, or with require("fs").readFileSync(0, "utf8").'],
      ['Can I use npm packages?', 'Not yet. Only the built-in Node.js modules are available.'],
    ],
  },
  {
    id: 'sql',
    pkg: 'sqlite3',
    name: 'SQL',
    piston: { language: 'sqlite3', version: '3.36.0', file: 'main.sql' },
    label: 'SQL (SQLite 3.36)',
    bookWords: ['sql', 'dbms', 'database', 'data analytics', 'power bi', 'excel'],
    starter: `-- Online SQL compiler by CodeKitab (SQLite)
CREATE TABLE students (id INTEGER, name TEXT, marks INTEGER);

INSERT INTO students VALUES (1, 'Aarav', 88), (2, 'Diya', 94), (3, 'Kabir', 71);

.mode column
.headers on
SELECT name, marks FROM students WHERE marks > 75 ORDER BY marks DESC;
`,
    faq: [
      ['Which database is this?', 'SQLite. Standard SQL such as CREATE, INSERT, SELECT, JOIN and GROUP BY works the same as in MySQL for practice.'],
      ['Is my data saved?', 'No. Every run starts with an empty database, so create your tables in the same program.'],
      ['How do I get a neat table?', 'Add .mode column and .headers on before your SELECT.'],
    ],
  },
  {
    id: 'typescript',
    pkg: 'typescript',
    name: 'TypeScript',
    piston: { language: 'typescript', version: '5.0.3', file: 'main' },
    label: 'TypeScript 5.0',
    bookWords: ['typescript', 'react', 'full-stack', 'javascript', 'node'],
    starter: `// Online TypeScript compiler by CodeKitab
interface Book {
  title: string;
  price: number;
}

const books: Book[] = [
  { title: "TypeScript for Indian Students", price: 499 },
  { title: "React for Indian Students", price: 499 },
];

const total: number = books.reduce((sum, b) => sum + b.price, 0);
books.forEach((b) => console.log(\`\${b.title}: ₹\${b.price}\`));
console.log("Total:", total);
`,
    faq: [
      ['Does it check my types?', 'Yes. Your code is compiled with the TypeScript 5.0 compiler first, so type errors are shown before it runs.'],
      ['Where does my code run?', 'After compiling, it runs on Node.js, so console.log works but document and window do not.'],
      ['Can I use React or npm packages here?', 'Not yet. This compiler is for learning the TypeScript language itself.'],
    ],
  },
  {
    id: 'bash',
    pkg: 'bash',
    name: 'Bash',
    piston: { language: 'bash', version: '5.2.0', file: 'main.sh' },
    label: 'Bash 5.2 (Linux shell)',
    bookWords: ['linux', ' git', 'shell', 'bash', 'operating system'],
    starter: `#!/bin/bash
# Online Bash (Linux shell) compiler by CodeKitab

read -p "Enter your name: " name
echo
echo "Hello, $name! Welcome to the Linux shell."

for lang in Python Java C++ Bash; do
  echo "Learning $lang"
done

echo "Today is $(date +%A)"
`,
    defaultStdin: 'Riya',
    faq: [
      ['Which commands can I use?', 'Bash 5.2 with common Linux commands such as echo, ls, cat, grep, sed, awk, sort, wc and cut.'],
      ['Can I use git or install packages?', 'No. Each run is a fresh, offline sandbox, so git, apt and internet access are not available.'],
      ['How do I give input to read?', 'Type the values in the Input box, one per line, before you press Run.'],
    ],
  },
];

module.exports = { LANGS, byId: Object.fromEntries(LANGS.map((l) => [l.id, l])) };
