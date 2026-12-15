// Languages: Piston runtime, starter program, SEO text and the words that match books.
'use strict';

const LANGS = [
  {
    id: 'python',
    pkg: 'python',
    name: 'Python',
    piston: { language: 'python', version: '3.12.0', file: 'main.py' },
    label: 'Python 3.12',
    bookWords: ['python'],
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
      ['Can I use numpy or pandas?', 'Not yet. This compiler runs the standard library, which covers everything in a Python course.'],
    ],
  },
  {
    id: 'c',
    pkg: 'gcc',
    name: 'C',
    piston: { language: 'c', version: '10.2.0', file: 'main' },
    label: 'C (GCC 10.2)',
    bookWords: [' c ', 'c programming', 'c language', 'c++'],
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
    bookWords: ['java'],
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
    bookWords: ['javascript', 'html', 'css', 'web development'],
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
    bookWords: ['sql', 'dbms', 'database', 'data science'],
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
];

module.exports = { LANGS, byId: Object.fromEntries(LANGS.map((l) => [l.id, l])) };
