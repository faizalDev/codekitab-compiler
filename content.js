// SEO content for each language page: a unique introduction and example programs.
// Each example can be loaded into the editor with its "Try it" button.
'use strict';

module.exports = {
  python: {
    keywords: 'online python compiler, python online, run python code online, python ide online, python compiler for students',
    intro: 'This free online Python compiler runs Python 3.12 on our servers, so it works the same on a cheap phone as on a laptop. Use it to practise your college lab programs, test a snippet from a tutorial, or check an answer before a placement test. Programs that use input() work too: type the values in the Input box before you press Run.',
    examples: [
      ['Check whether a number is prime', `n = int(input())
if n < 2:
    print(n, "is not prime")
else:
    for i in range(2, int(n ** 0.5) + 1):
        if n % i == 0:
            print(n, "is not prime")
            break
    else:
        print(n, "is prime")
`, '29'],
      ['Print the Fibonacci series', `n = 10
a, b = 0, 1
for _ in range(n):
    print(a, end=" ")
    a, b = b, a + b
print()
`, ''],
      ['Check whether a string is a palindrome', `word = input().strip().lower()
if word == word[::-1]:
    print(word, "is a palindrome")
else:
    print(word, "is not a palindrome")
`, 'Madam'],
    ],
  },
  c: {
    keywords: 'online c compiler, c compiler online, run c program online, gcc online, c programming online',
    intro: 'This free online C compiler uses GCC 10.2, the compiler used in most university labs in India. Write your program, give scanf() its values in the Input box, and press Run to compile and run it in a couple of seconds. Compile errors are shown in red with the line number, so you can fix them quickly.',
    examples: [
      ['Check whether a number is prime', `#include <stdio.h>

int main() {
    int n, i, isPrime = 1;
    scanf("%d", &n);
    if (n < 2) isPrime = 0;
    for (i = 2; i * i <= n; i++) {
        if (n % i == 0) { isPrime = 0; break; }
    }
    printf("%d is %s\\n", n, isPrime ? "prime" : "not prime");
    return 0;
}
`, '29'],
      ['Factorial of a number', `#include <stdio.h>

int main() {
    int n, i;
    unsigned long long fact = 1;
    scanf("%d", &n);
    for (i = 1; i <= n; i++) fact *= i;
    printf("Factorial of %d = %llu\\n", n, fact);
    return 0;
}
`, '10'],
      ['Sum and average of an array', `#include <stdio.h>

int main() {
    int marks[] = {78, 92, 65, 88, 71};
    int n = sizeof(marks) / sizeof(marks[0]);
    int sum = 0;
    for (int i = 0; i < n; i++) sum += marks[i];
    printf("Sum = %d, Average = %.2f\\n", sum, (float)sum / n);
    return 0;
}
`, ''],
    ],
  },
  cpp: {
    keywords: 'online c++ compiler, cpp compiler online, run c++ online, c++ ide online, g++ online',
    intro: 'This free online C++ compiler uses GCC 10.2 with C++17, so the STL (vector, map, set, sort and the rest) works out of the box. It is handy for data structures practice, competitive programming and college assignments. Read input with cin by typing the values in the Input box before you press Run.',
    examples: [
      ['Sort numbers with the STL', `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    vector<int> v = {42, 7, 19, 3, 88, 25};
    sort(v.begin(), v.end());
    for (int x : v) cout << x << " ";
    cout << endl;
    return 0;
}
`, ''],
      ['A simple class with a constructor', `#include <iostream>
#include <string>
using namespace std;

class Student {
    string name;
    int marks;
public:
    Student(string n, int m) : name(n), marks(m) {}
    void show() const {
        cout << name << " scored " << marks
             << (marks >= 40 ? " (pass)" : " (fail)") << endl;
    }
};

int main() {
    Student a("Aarav", 88), b("Diya", 35);
    a.show();
    b.show();
    return 0;
}
`, ''],
      ['Count word frequency with map', `#include <iostream>
#include <map>
#include <string>
using namespace std;

int main() {
    map<string, int> freq;
    string word;
    while (cin >> word) freq[word]++;
    for (auto &p : freq) cout << p.first << ": " << p.second << endl;
    return 0;
}
`, 'to be or not to be'],
    ],
  },
  java: {
    keywords: 'online java compiler, java compiler online, run java online, java ide online, java programming online',
    intro: 'This free online Java compiler runs Java 15, enough for everything taught in a college Java course, from loops and arrays to classes, inheritance and collections. Read input with Scanner by typing the values in the Input box before you press Run. Keep your main() method in the first class of the file.',
    examples: [
      ['Check whether a number is prime', `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        int n = new Scanner(System.in).nextInt();
        boolean prime = n > 1;
        for (int i = 2; i * i <= n; i++) {
            if (n % i == 0) { prime = false; break; }
        }
        System.out.println(n + (prime ? " is prime" : " is not prime"));
    }
}
`, '29'],
      ['Factorial using recursion', `public class Main {
    static long factorial(int n) {
        return n <= 1 ? 1 : n * factorial(n - 1);
    }

    public static void main(String[] args) {
        for (int i = 1; i <= 10; i++) {
            System.out.println(i + "! = " + factorial(i));
        }
    }
}
`, ''],
      ['Reverse a string', `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        String s = new Scanner(System.in).nextLine();
        String reversed = new StringBuilder(s).reverse().toString();
        System.out.println("Reversed: " + reversed);
    }
}
`, 'CodeKitab'],
    ],
  },
  javascript: {
    keywords: 'online javascript compiler, run javascript online, js compiler online, node js online, javascript playground',
    intro: 'This free online JavaScript compiler runs your code on Node.js 20, so you can practise modern JavaScript (let and const, arrow functions, classes, map, filter and reduce) without installing anything. It is a good place to learn the language itself before moving on to web pages. Use console.log() to see your output.',
    examples: [
      ['FizzBuzz', `for (let i = 1; i <= 15; i++) {
  if (i % 15 === 0) console.log("FizzBuzz");
  else if (i % 3 === 0) console.log("Fizz");
  else if (i % 5 === 0) console.log("Buzz");
  else console.log(i);
}
`, ''],
      ['map, filter and reduce', `const marks = [78, 92, 35, 88, 41, 66];

const passed = marks.filter((m) => m >= 40);
const withGrace = passed.map((m) => Math.min(m + 5, 100));
const average = withGrace.reduce((a, b) => a + b, 0) / withGrace.length;

console.log("Passed:", passed);
console.log("With grace marks:", withGrace);
console.log("Average:", average.toFixed(2));
`, ''],
      ['Count words in a sentence', `const text = "the quick brown fox jumps over the lazy dog the end";
const counts = {};
for (const w of text.split(" ")) counts[w] = (counts[w] || 0) + 1;
console.log(counts);
`, ''],
    ],
  },
  sql: {
    keywords: 'online sql compiler, sql online, run sql queries online, sqlite online, sql practice online',
    intro: 'This free online SQL compiler runs your queries on SQLite, which supports the standard SQL taught in DBMS courses: CREATE TABLE, INSERT, SELECT, WHERE, JOIN, GROUP BY, ORDER BY and subqueries. Each run starts with an empty database, so create and fill your tables at the top of the program. Add .mode column and .headers on to see results as a neat table.',
    examples: [
      ['GROUP BY with COUNT and AVG', `CREATE TABLE students (name TEXT, branch TEXT, marks INTEGER);
INSERT INTO students VALUES
  ('Aarav', 'CSE', 88), ('Diya', 'CSE', 94), ('Kabir', 'ECE', 71),
  ('Meera', 'ECE', 82), ('Rohan', 'ME', 65);

.mode column
.headers on
SELECT branch, COUNT(*) AS students, ROUND(AVG(marks), 1) AS avg_marks
FROM students GROUP BY branch ORDER BY avg_marks DESC;
`, ''],
      ['JOIN two tables', `CREATE TABLE books (id INTEGER, title TEXT, price INTEGER);
CREATE TABLE orders (id INTEGER, book_id INTEGER, qty INTEGER);
INSERT INTO books VALUES (1, 'Python', 499), (2, 'Java', 499), (3, 'C++', 499);
INSERT INTO orders VALUES (1, 1, 2), (2, 3, 1), (3, 1, 1);

.mode column
.headers on
SELECT b.title, SUM(o.qty) AS copies, SUM(o.qty * b.price) AS revenue
FROM orders o JOIN books b ON b.id = o.book_id
GROUP BY b.title;
`, ''],
      ['Top 3 with ORDER BY and LIMIT', `CREATE TABLE scores (player TEXT, score INTEGER);
INSERT INTO scores VALUES ('Riya', 920), ('Arjun', 870), ('Sara', 990), ('Dev', 640), ('Isha', 905);

.mode column
.headers on
SELECT player, score FROM scores ORDER BY score DESC LIMIT 3;
`, ''],
    ],
  },
};
