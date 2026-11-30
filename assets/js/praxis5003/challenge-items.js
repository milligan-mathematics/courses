/* Praxis 5003 challenge problems for MATH 253 final review (Dec 1 and Dec 3, 2026).
   64 original problems, 2-3 per diagnostic topic, harder than a typical 5003 item, written for a class to wrestle together.
   Same item shape as the diagnostic bank (../praxis-5003-kit/SPEC-5003.md) plus:
     level:      'hard'    = the hard end of what the 5003 asks
                 'stretch' = a notch past the test, chosen because it is worth arguing about
     hint:       a nudge to reveal before the answer
     answerText: how the key is shown (all items)
     discuss:    optional follow-up question for the class
   Choices are shown in the order written (no shuffling); keys are recomputed in checks.py.
   Kept clear of: the 13 ETS Study Companion samples, the 290 diagnostic items, and every item on the Fall 2026 final
   (Part 1 group problems and Part 2 individual items); checks.py runs a word-overlap check against both. */
window.PXC = window.PXC || {};
(function () {
  var R = String.raw;
  PXC.items = [

    /* ======================= NUMBERS AND OPERATIONS ======================= */

    /* NO1 Place value */
    {
      id: 'NO1-C1', topic: 'NO1', type: 'mc', level: 'hard',
      stem: R`A whole number is rounded to the nearest ten, and then that result is rounded to the nearest hundred. The final result is 300. When the same whole number is rounded <i>directly</i> to the nearest hundred, the result is 200. Which number could it be?`,
      choices: ['244', '247', '251', '255'], answer: 1, answerText: 'B (247)',
      hint: R`Try each choice both ways. Pay attention to any number that becomes exactly 250 after the first rounding.`,
      explain: R`Rounding 247 to the nearest ten gives 250, and rounding 250 to the nearest hundred gives 300. Rounded directly, 247 is less than 250, so it rounds to 200. The first rounding pushed 247 up to the halfway point, and the second rounding then pushed it over. Only 245, 246, 247, 248 and 249 behave this way.
        <br><i>The other choices:</i> 244 goes to 240 and then to 200, so it gives 200 both ways. 251 and 255 give 300 both ways.`,
      discuss: R`Which whole numbers give different answers the two ways? Why should a rounding question always start from the original number, not from an earlier rounding?`
    },
    {
      id: 'NO1-C2', topic: 'NO1', type: 'multi', level: 'hard',
      stem: R`Select <b>all</b> that apply. Which of these are equal to $4{,}060$?`,
      choices: ['406 tens', '40 hundreds and 6 tens', '3 thousands, 10 hundreds, and 6 tens', '4 thousands and 6 ones', '40.6 hundreds', '4,060 hundredths'],
      answer: [0, 1, 2, 4], answerText: 'A, B, C, E',
      hint: R`Turn each choice back into a plain number. How much is one ten? One hundred? One hundredth?`,
      explain: R`406 tens is $406 \times 10 = 4{,}060$. 40 hundreds and 6 tens is $4{,}000 + 60$. 3 thousands, 10 hundreds, and 6 tens is $3{,}000 + 1{,}000 + 60$. 40.6 hundreds is $40.6 \times 100 = 4{,}060$.
        <br><i>The traps:</i> 4 thousands and 6 ones is $4{,}006$ (the 6 is in the tens place, not the ones place). 4,060 hundredths is $4{,}060 \div 100 = 40.6$.`,
      discuss: R`Choice C is the regrouping a student needs to subtract $4{,}060 - 1{,}875$ with the standard algorithm. Why?`
    },

    /* NO2 Problem situations and inverse operations */
    {
      id: 'NO2-C1', topic: 'NO2', type: 'num', level: 'hard',
      stem: R`Theo gave away $\frac{2}{5}$ of his baseball cards. Then he gave away $\frac{1}{3}$ of the cards he had left. He now has 24 cards. How many cards did Theo have at first?`,
      answer: 60, answerText: '60 cards',
      hint: R`Draw one strip for all of his cards, cut into fifths. After the first gift, how much of the strip is left? Then cut that part into thirds.`,
      explain: R`After giving away $\frac{2}{5}$, Theo has $\frac{3}{5}$ of his cards. One third of that is $\frac{1}{5}$ of the original, so he gives away one more fifth and keeps $\frac{2}{5}$. So $\frac{2}{5}$ of the cards is 24, one fifth is 12, and all five fifths are 60.
        <br>Check: $60 \to$ gives away 24, leaving 36 $\to$ gives away 12, leaving 24.
        <br><i>The trap:</i> taking $\frac{1}{3}$ of the <i>original</i> cards. That leaves $1 - \frac{2}{5} - \frac{1}{3} = \frac{4}{15}$, and $\frac{4}{15}$ of 90 is 24, so this error gives 90.`,
      discuss: R`Why is "$\frac{1}{3}$ of what was left" not the same as "$\frac{1}{3}$ of the cards"? What answer would you get if you worked backward from 24 instead?`
    },
    {
      id: 'NO2-C2', topic: 'NO2', type: 'num', level: 'hard', calc: true,
      stem: R`A school is ordering pizza for 130 people. Each person will get 3 slices, and each pizza is cut into 8 slices. Each pizza costs \$11.50. What is the least the school can spend and still have enough pizza? Give your answer in dollars.`,
      answer: 563.5, answerText: '\\$563.50',
      hint: R`How many slices are needed? How many pizzas is that, and what should you do with a remainder?`,
      explain: R`The school needs $130 \times 3 = 390$ slices. $390 \div 8 = 48.75$, so 48 pizzas are not enough (only 384 slices). It must buy 49 pizzas: $49 \times 11.50 = 563.50$ dollars.
        <br><i>The traps:</i> multiplying the cost by 48.75 (about \$560.63; you cannot buy part of a pizza) or by 48 (\$552.00, six slices short).`
    },
    {
      id: 'NO2-C3', topic: 'NO2', type: 'num', level: 'hard',
      stem: R`Ana has 3 times as many stamps as Ben. If Ana gives Ben 12 of her stamps, they will have the same number of stamps. How many stamps does Ana have now?`,
      answer: 36, answerText: '36 stamps',
      hint: R`Draw Ben's stamps as one box and Ana's as three of the same boxes. To make the two strips equal, how many boxes have to move?`,
      explain: R`Ana has 3 boxes and Ben has 1, so Ana has 2 more boxes. To even them out, Ana gives Ben half the difference: 1 box. So 1 box is 12 stamps, and Ana has $3 \times 12 = 36$.
        <br>Check: Ana 36, Ben 12. After the gift, both have 24.
        <br><i>The trap:</i> thinking the difference is 12. Giving away 12 stamps closes a gap of 24, because Ana loses 12 and Ben gains 12. That error makes 2 boxes equal 12 and gives 18.`
    },

    /* NO3 Algorithms and strategies */
    {
      id: 'NO3-C1', topic: 'NO3', type: 'mc', level: 'hard', task: [6, 7],
      stem: R`A student's work on two problems is shown.
        <div class="work">$23 \times 4 = 812$<br>$46 \times 3 = 1218$</div>
        If the student uses the same method, what will the student write for $38 \times 5$?`,
      choices: ['190', '150', '1540', '4015'], answer: 2, answerText: 'C (1540)',
      hint: R`Look for where 8 and 12 come from in the first problem. Then do the same thing to $38 \times 5$.`,
      explain: R`The student multiplies each digit by the one-digit factor and writes the products side by side: $2 \times 4 = 8$ and $3 \times 4 = 12$ give "812", and $4 \times 3 = 12$ and $6 \times 3 = 18$ give "1218". For $38 \times 5$: $3 \times 5 = 15$ and $8 \times 5 = 40$, so the student writes 1540.
        <br>The misconception is place value: the 3 in 38 means 3 tens, so the first product is $30 \times 5 = 150$, and the partial products must be <i>added</i>: $150 + 40 = 190$.
        <br><i>The other choices:</i> 190 is the correct product, not what this student writes. 150 is one partial product. 4015 writes the products in the other order.`,
      discuss: R`How would you use an area model or partial products to show this student why $38 \times 5$ is not 1540?`
    },
    {
      id: 'NO3-C2', topic: 'NO3', type: 'mc', level: 'hard', task: [1, 6],
      stem: R`Kira finds $2{,}003 - 1{,}467$ by rewriting it as $1{,}999 - 1{,}463$. Which statement about Kira's method is correct?`,
      choices: [
        R`It does not work. To keep the answer the same, she should subtract 4 from $2{,}003$ and <i>add</i> 4 to $1{,}467$.`,
        R`It works only because $2{,}003$ is close to a multiple of 1,000.`,
        R`It does not work. Changing both numbers changes the difference, so she must add 4 to $1{,}999 - 1{,}463$.`,
        R`It works. Subtracting 4 from both numbers keeps the difference the same, so $2{,}003 - 1{,}467 = 1{,}999 - 1{,}463 = 536$.`
      ], answer: 3, answerText: 'D',
      hint: R`Put both numbers on a number line. What happens to the distance between them if both slide 4 to the left?`,
      explain: R`A difference is the distance between two numbers. Sliding both numbers down by 4 keeps that distance the same, so $2{,}003 - 1{,}467 = 1{,}999 - 1{,}463 = 536$. Kira picked 4 so that she would not have to regroup across the zeros.
        <br><i>The trap:</i> choice A is the rule for <i>addition</i> ($398 + 247 = 400 + 245$), where you move an amount from one addend to the other. For subtraction you shift both numbers the same way.`,
      discuss: R`Why do the compensation rules for addition and subtraction go in opposite directions?`
    },

    /* NO4 Fraction concepts */
    {
      id: 'NO4-C1', topic: 'NO4', type: 'multi', level: 'stretch',
      stem: R`Select <b>all</b> that apply. The numbers $a$ and $b$ are both fractions between 0 and 1. Which statements <i>must</i> be true?`,
      choices: [
        R`$a \times b$ is less than both $a$ and $b$.`,
        R`$a \div b$ is greater than $a$.`,
        R`$a + b$ is less than 1.`,
        R`$a \div b$ is less than 1.`,
        R`$b \div a$ is greater than $b$.`
      ], answer: [0, 1, 4], answerText: 'A, B, E',
      hint: R`Test a few pairs, such as $\frac{1}{2}$ and $\frac{1}{3}$, or $\frac{3}{4}$ and $\frac{1}{2}$. One counterexample is enough to knock out a statement.`,
      explain: R`A: multiplying $a$ by $b$ takes a part of $a$ that is less than all of it, so $a \times b < a$; by the same reasoning, $a \times b < b$. B: dividing by a number less than 1 asks how many of those small pieces fit into $a$, and more than one piece's worth fits, so $a \div b > a$. E is B with the letters switched.
        <br><i>The false ones:</i> C fails for $a = b = \frac{2}{3}$ (the sum is $\frac{4}{3}$). D fails for $a = \frac{3}{4}$, $b = \frac{1}{2}$ (the quotient is $\frac{3}{2}$).`,
      discuss: R`A student says "multiplying makes bigger, dividing makes smaller." For which numbers is that true, and how would you show a fourth grader?`
    },
    {
      id: 'NO4-C2', topic: 'NO4', type: 'multi', level: 'stretch',
      stem: R`A unit fraction has a numerator of 1, such as $\frac{1}{2}$ or $\frac{1}{7}$. Which <b>TWO</b> fractions can be written as the sum of two <i>different</i> unit fractions?`,
      choices: [R`$\frac{4}{5}$`, R`$\frac{7}{12}$`, R`$\frac{5}{7}$`, R`$\frac{7}{10}$`], answer: [1, 3], answerText: 'B and D',
      hint: R`The largest unit fraction you can use is $\frac{1}{2}$, and the next is $\frac{1}{3}$. Subtract one of them and look at what is left.`,
      explain: R`$\frac{7}{12} = \frac{1}{3} + \frac{1}{4}$ and $\frac{7}{10} = \frac{1}{2} + \frac{1}{5}$.
        <br><i>Why the others fail:</i> if you do not use $\frac{1}{2}$, the biggest possible sum is $\frac{1}{3} + \frac{1}{4} = \frac{7}{12}$, and both $\frac{4}{5}$ and $\frac{5}{7}$ are bigger than that. So $\frac{1}{2}$ must be one of the two. But $\frac{4}{5} - \frac{1}{2} = \frac{3}{10}$ and $\frac{5}{7} - \frac{1}{2} = \frac{3}{14}$, and neither is a unit fraction.`,
      discuss: R`Ancient Egyptian scribes wrote fractions as sums of different unit fractions. Can every fraction less than 1 be written as a sum of different unit fractions if you may use more than two?`
    },
    {
      id: 'NO4-C3', topic: 'NO4', type: 'num', level: 'hard',
      stem: R`In a class, $\frac{2}{3}$ of the students are girls. Three-fourths of the girls and $\frac{1}{2}$ of the boys walk to school. What fraction of the whole class walks to school?`,
      answer: 2 / 3, answerText: R`$\frac{2}{3}$`,
      hint: R`Pick a class size that makes every fraction a whole number, such as 12, or draw an area model.`,
      explain: R`Girls who walk: $\frac{3}{4}$ of $\frac{2}{3}$ of the class is $\frac{3}{4} \times \frac{2}{3} = \frac{1}{2}$ of the class. Boys who walk: the boys are $\frac{1}{3}$ of the class, and $\frac{1}{2}$ of them walk, which is $\frac{1}{6}$ of the class. Together: $\frac{1}{2} + \frac{1}{6} = \frac{2}{3}$.
        <br>With 12 students: 8 girls, 6 of whom walk; 4 boys, 2 of whom walk; 8 of 12 walk.
        <br><i>The traps:</i> averaging $\frac{3}{4}$ and $\frac{1}{2}$ to get $\frac{5}{8}$ (that ignores that there are more girls than boys) and adding them to get $\frac{5}{4}$ (more than the whole class).`
    },

    /* NO5 Order of operations and properties */
    {
      id: 'NO5-C1', topic: 'NO5', type: 'num', level: 'stretch',
      stem: R`Place exactly one pair of parentheses in the expression below so that its value is as large as possible. What is that largest value?
        $$2 + 6 \times 4 - 3^2$$`,
      answer: 529, answerText: R`529, from $(2 + 6 \times 4 - 3)^2$`,
      hint: R`The exponent is the most powerful operation here. What is the biggest number you could put under it?`,
      explain: R`With no parentheses the value is $2 + 24 - 9 = 17$. Parentheses that end just before the exponent make the exponent apply to everything inside them. The biggest choice is $(2 + 6 \times 4 - 3)^2 = 23^2 = 529$.
        <br>Some other placements: $(6 \times 4 - 3)^2 + 2 = 443$; $(2 + 6) \times 4 - 3^2 = 23$; $2 + 6 \times (4 - 3)^2 = 8$; $2 + 6 \times (4 - 3^2) = -28$.`,
      discuss: R`Is there a placement that gives the smallest value? Why does $(4 - 3)^2$ mean something different from $4 - 3^2$?`
    },
    {
      id: 'NO5-C2', topic: 'NO5', type: 'multi', level: 'stretch',
      stem: R`Select <b>all</b> that apply. Which equations are true for all numbers $a$, $b$, and $c$ (whenever no division by 0 occurs)?`,
      choices: [
        R`$a - b = b - a$`,
        R`$(a \times b) \times c = a \times (b \times c)$`,
        R`$(a \div b) \div c = a \div (b \div c)$`,
        R`$a \times (b - c) = a \times b - a \times c$`,
        R`$a \div (b + c) = a \div b + a \div c$`,
        R`$(a + b) \div c = a \div c + b \div c$`
      ], answer: [1, 3, 5], answerText: 'B, D, F',
      hint: R`Try small numbers, such as $a = 12$, $b = 6$, $c = 2$. One failure is enough to rule an equation out.`,
      explain: R`B is the associative property of multiplication. D is the distributive property over subtraction. F is true because $(a + b) \div c = (a + b) \times \frac{1}{c}$, and multiplication distributes.
        <br><i>Counterexamples:</i> A: $5 - 3 = 2$ but $3 - 5 = -2$. C: $(12 \div 6) \div 2 = 1$ but $12 \div (6 \div 2) = 4$. E: $12 \div (2 + 4) = 2$ but $12 \div 2 + 12 \div 4 = 9$.`,
      discuss: R`F says you may split the number being divided; E says you may split the divisor. Which one did the student use who computed $126 \div 6$ as $120 \div 6 + 6 \div 6$?`
    },

    /* NO6 Models and representations of operations */
    {
      id: 'NO6-C1', topic: 'NO6', type: 'num', level: 'hard', task: [4, 6],
      stem: R`Kai uses the area model below to multiply $2\frac{1}{2} \times 1\frac{1}{3}$. He says the product is $2\frac{1}{6}$, because $2 \times 1 = 2$ and $\frac{1}{2} \times \frac{1}{3} = \frac{1}{6}$. What is the total area, in square units, of the parts of the model that Kai left out?`,
      figure: { type: 'svg', alt: 'A rectangle 2 and one half units wide and 1 and one third units tall. A vertical line splits the width into 2 and one half; a horizontal line splits the height into 1 and one third, making four smaller rectangles.',
        svg: '<svg viewBox="0 0 330 200" xmlns="http://www.w3.org/2000/svg"><rect x="50" y="34" width="250" height="133.3"/><line x1="250" y1="34" x2="250" y2="167.3"/><line x1="50" y1="134" x2="300" y2="134"/><text class="up" x="150" y="24" text-anchor="middle">2</text><text class="up" x="275" y="24" text-anchor="middle">½</text><text class="up" x="38" y="89" text-anchor="end">1</text><text class="up" x="38" y="157" text-anchor="end">⅓</text></svg>' },
      answer: 7 / 6, answerText: R`$\frac{7}{6}$, or $1\frac{1}{6}$`,
      hint: R`The two cuts make four rectangles. Which two did Kai find? Find the areas of the other two.`,
      explain: R`The four parts are $2 \times 1 = 2$, $2 \times \frac{1}{3} = \frac{2}{3}$, $\frac{1}{2} \times 1 = \frac{1}{2}$, and $\frac{1}{2} \times \frac{1}{3} = \frac{1}{6}$. Kai counted only the first and last. The two he left out total $\frac{2}{3} + \frac{1}{2} = \frac{7}{6}$.
        <br>So the product is $2\frac{1}{6} + 1\frac{1}{6} = 3\frac{1}{3}$. Check: $\frac{5}{2} \times \frac{4}{3} = \frac{20}{6} = 3\frac{1}{3}$.`,
      discuss: R`Kai's mistake is the same one as $(2 + \frac{1}{2})(1 + \frac{1}{3}) = 2 \times 1 + \frac{1}{2} \times \frac{1}{3}$. Where else do students make it?`
    },
    {
      id: 'NO6-C2', topic: 'NO6', type: 'num', level: 'hard',
      stem: R`On the number line, the tick marks are equally spaced and only 0 and $\frac{2}{3}$ are labeled. What number is at point $P$?`,
      figure: { type: 'numberline', range: [0, 2], step: 1 / 6, den: 6,
        hideLabels: [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12].map(function (k) { return k / 6; }),
        points: [{ x: 1.5, label: 'P' }],
        alt: 'A number line with 13 equally spaced tick marks. Only the first tick, 0, and the fifth tick, two thirds, are labeled. Point P is on the tenth tick, nine spaces to the right of 0.' },
      answer: 1.5, answerText: R`$\frac{3}{2}$, or $1\frac{1}{2}$`,
      hint: R`Four equal spaces make $\frac{2}{3}$. How much is one space?`,
      explain: R`From 0 to $\frac{2}{3}$ there are 4 equal spaces, so each space is $\frac{2}{3} \div 4 = \frac{1}{6}$. Point $P$ is 9 spaces from 0, so it is at $\frac{9}{6} = \frac{3}{2}$.
        <br><i>The traps:</i> reading each space as $\frac{1}{4}$ (because there are 4 of them), which gives $\frac{9}{4}$, or as $\frac{1}{3}$ (because the label says thirds), which gives 3.`
    },

    /* NO7 Comparing, ordering, and converting */
    {
      id: 'NO7-C1', topic: 'NO7', type: 'multi', level: 'hard',
      stem: R`Without a calculator, decide which <b>TWO</b> statements are true.`,
      choices: [
        R`$\frac{23}{24} < \frac{24}{25}$`,
        R`$\frac{7}{8} > \frac{9}{10}$`,
        R`$\frac{5}{12} < \frac{4}{9}$`,
        R`$\frac{3}{5} > \frac{7}{11}$`,
        R`$\frac{13}{27} > \frac{1}{2}$`
      ], answer: [0, 2], answerText: 'A and C',
      hint: R`Each statement has a shortcut. How far is each fraction from 1? From $\frac{1}{2}$?`,
      explain: R`A: $\frac{23}{24}$ is $\frac{1}{24}$ short of 1 and $\frac{24}{25}$ is $\frac{1}{25}$ short. The smaller gap belongs to the bigger number, so A is true. C: both are less than $\frac{1}{2}$; $\frac{5}{12}$ is $\frac{1}{12}$ below $\frac{1}{2}$ and $\frac{4}{9}$ is only $\frac{1}{18}$ below, so $\frac{4}{9}$ is bigger and C is true.
        <br><i>The false ones:</i> B: $\frac{7}{8}$ is $\frac{1}{8}$ short of 1 and $\frac{9}{10}$ only $\frac{1}{10}$ short, so $\frac{7}{8} < \frac{9}{10}$. D: $\frac{3}{5} = 0.6$ and $\frac{7}{11} \approx 0.636$. E: half of 27 is 13.5, so $\frac{13}{27} < \frac{1}{2}$.`,
      discuss: R`Name the strategy you used for each one: missing piece, benchmark $\frac{1}{2}$, common denominator, or decimals. Which strategies would you teach first?`
    },
    {
      id: 'NO7-C2', topic: 'NO7', type: 'multi', level: 'hard',
      stem: R`Select <b>all</b> that apply. Which numbers are greater than $0.6$ and less than $\frac{2}{3}$?`,
      choices: [R`$\frac{5}{8}$`, R`$0.67$`, R`$65\%$`, R`$\frac{3}{5}$`, R`$0.\overline{6}$`, R`$\frac{7}{11}$`], answer: [0, 2, 5], answerText: 'A, C, F',
      hint: R`Write everything as a decimal with at least three places. Is $0.666\ldots$ less than $\frac{2}{3}$?`,
      explain: R`$\frac{2}{3} = 0.666\ldots$, so we need numbers between $0.6$ and $0.666\ldots$: $\frac{5}{8} = 0.625$, $65\% = 0.65$, and $\frac{7}{11} = 0.6363\ldots$ all qualify.
        <br><i>The traps:</i> $0.67$ is a little <i>more</i> than $\frac{2}{3}$. $\frac{3}{5} = 0.6$ is equal to the lower end, not greater. $0.\overline{6}$ is exactly $\frac{2}{3}$, not less.`
    },

    /* NO8 Ratios, rates, and percents */
    {
      id: 'NO8-C1', topic: 'NO8', type: 'num', level: 'hard',
      stem: R`In a club, the ratio of boys to girls is $4:7$. After 9 more boys join the club (and no one leaves), the number of boys is equal to the number of girls. How many girls are in the club?`,
      answer: 21, answerText: '21 girls',
      hint: R`Draw 4 equal boxes for the boys and 7 for the girls. The 9 new boys fill in the difference.`,
      explain: R`The girls have 3 more boxes than the boys, and the 9 new boys make up that difference, so 3 boxes are 9 people and 1 box is 3. The girls are $7 \times 3 = 21$. (The boys went from 12 to 21.)
        <br><i>The trap:</i> treating 9 as one box (girls $= 63$) or adding 9 to the ratio numbers ($4 + 9 = 13$).`
    },
    {
      id: 'NO8-C2', topic: 'NO8', type: 'mc', level: 'stretch',
      stem: R`At a school, 40% of the students are in the band. Of the band members, 25% also sing in the choir. In all, 30% of the students sing in the choir. What percent of the choir members are in the band?`,
      choices: [R`10%`, R`25%`, R`$33\frac{1}{3}\%$`, R`75%`], answer: 2, answerText: R`C ($33\frac{1}{3}\%$)`,
      hint: R`Pretend the school has 100 students (or 200). How many are in both the band and the choir?`,
      explain: R`Out of 100 students, 40 are in the band and 25% of those, 10 students, also sing. The choir has 30 students, and 10 of them are in the band: $\frac{10}{30} = 33\frac{1}{3}\%$.
        <br><i>The traps:</i> 10% is the percent of <i>all students</i> who are in both. 25% is the percent of the <i>band</i> who sing. 75% is $30\% \div 40\%$, which does not answer any question here.`,
      discuss: R`In each percent in the problem, what is the whole? Why does the answer change when the whole changes?`
    },
    {
      id: 'NO8-C3', topic: 'NO8', type: 'num', level: 'hard',
      stem: R`Printer A prints 18 pages every 40 seconds. Printer B prints 33 pages per minute. The two printers start at the same time and work together on a 900-page job. How many minutes does the job take?`,
      answer: 15, answerText: '15 minutes',
      hint: R`Put both printers in the same unit first: pages per minute.`,
      explain: R`Printer A prints 18 pages in 40 seconds, which is 9 pages per 20 seconds, or 27 pages per minute. Together the printers print $27 + 33 = 60$ pages per minute, so 900 pages take $900 \div 60 = 15$ minutes.
        <br><i>The trap:</i> adding 18 and 33 as if both were per minute (51 pages per minute, about 17.6 minutes).`
    },

    /* NO9 Number theory */
    {
      id: 'NO9-C1', topic: 'NO9', type: 'num', level: 'hard',
      stem: R`What is the smallest positive whole number $n$ for which $90 \times n$ is a perfect square?`,
      answer: 10, answerText: R`10 ($90 \times 10 = 900 = 30^2$)`,
      hint: R`Write the prime factorization of 90. In a perfect square, how many times must each prime appear?`,
      explain: R`$90 = 2 \times 3^2 \times 5$. In a perfect square every prime appears an even number of times. The 3s are already paired, but 2 and 5 each need a partner, so $n = 2 \times 5 = 10$, and $90 \times 10 = 900 = 30^2$.
        <br><i>The traps:</i> 90 works ($90 \times 90$ is a square) but is not the smallest; 2 and 5 each fix only one of the two unpaired primes.`
    },
    {
      id: 'NO9-C2', topic: 'NO9', type: 'num', level: 'stretch',
      stem: R`What is the smallest whole number that has exactly 10 factors?`,
      answer: 48, answerText: '48',
      hint: R`The number of factors comes from the prime factorization: $2^a \times 3^b$ has $(a + 1)(b + 1)$ factors. Which exponents give 10?`,
      explain: R`A number $2^a \times 3^b \times \cdots$ has $(a + 1)(b + 1)\cdots$ factors, because each factor picks how many 2s (0 to $a$), how many 3s, and so on. To get 10 we need $10 = 10$ (one prime to the 9th power) or $10 = 5 \times 2$ (one prime to the 4th and another to the 1st). The candidates are $2^9 = 512$, $2^4 \times 3 = 48$, and $3^4 \times 2 = 162$. The smallest is 48.
        <br>Check: the factors of 48 are 1, 2, 3, 4, 6, 8, 12, 16, 24, 48.`,
      discuss: R`In the locker problem, the lockers left open had an odd number of factors. How does the factor-count rule explain why those are exactly the perfect squares?`
    },

    /* NO10 Reasonableness, estimation, and mental math */
    {
      id: 'NO10-C1', topic: 'NO10', type: 'mc', level: 'hard',
      stem: R`Which is the best estimate of $0.48 \times 812 \div 0.26$?`,
      choices: ['15', '150', '1,500', '15,000'], answer: 2, answerText: 'C (1,500)',
      hint: R`$0.48$ is about $\frac{1}{2}$ and $0.26$ is about $\frac{1}{4}$. What does dividing by $\frac{1}{4}$ do?`,
      explain: R`$0.48 \times 812$ is about half of 800, or 400. Dividing by $0.26$ is about dividing by $\frac{1}{4}$, which is the same as multiplying by 4, so the result is about 1,600. The closest choice is 1,500. (The exact value is about 1,499.)
        <br><i>The trap:</i> treating "divide by 0.26" as making the number smaller (choices A and B).`
    },
    {
      id: 'NO10-C2', topic: 'NO10', type: 'multi', level: 'stretch',
      stem: R`Without finding exact values, decide which <b>TWO</b> of these are greater than 1.`,
      choices: [R`$0.98 \times 1.03$`, R`$0.9 \times 1.1$`, R`$1.01 \div 0.99$`, R`$\frac{5}{6} + \frac{1}{7}$`, R`$0.99 \div 1.01$`], answer: [0, 2], answerText: 'A and C',
      hint: R`Think of $\times 1.03$ as "add 3%" and $\times 0.98$ as "take away 2%". Which change is bigger, and what is it a percent of?`,
      explain: R`A: $1.03$ minus 2% of $1.03$ is $1.03 - 0.0206 = 1.0094$, a little more than 1. C: a number greater than 1 divided by a number less than 1 is greater than 1.
        <br><i>The false ones:</i> B: $0.9$ plus 10% of $0.9$ is $0.99$, because the 10% is of $0.9$, not of 1. D: $\frac{1}{7} < \frac{1}{6}$, so the sum is less than $\frac{5}{6} + \frac{1}{6} = 1$. E: the numerator is less than the denominator.`,
      discuss: R`A price goes up 10% and then down 10%. Is it back where it started? Use choice B to explain.`
    },

    /* ======================= ALGEBRAIC THINKING ======================= */

    /* AT1 Expressions versus equations; vocabulary */
    {
      id: 'AT1-C1', topic: 'AT1', type: 'multi', level: 'hard',
      stem: R`Select <b>all</b> that apply. Which statements about the expression $4(n - 3) + \frac{n}{2} - 9$ are true?`,
      choices: [
        R`As written, the expression has three terms.`,
        R`4 is a factor of the first term.`,
        R`The coefficient of $n$ in the second term is 2.`,
        R`When the expression is simplified, its constant term is $-21$.`,
        R`When the expression is simplified, the coefficient of $n$ is 5.`
      ], answer: [0, 1, 3], answerText: 'A, B, D',
      hint: R`Terms are separated by $+$ and $-$ signs that are not inside parentheses. Then distribute and combine like terms.`,
      explain: R`As written, the terms are $4(n - 3)$, $\frac{n}{2}$, and $-9$, and 4 is a factor of the first one. Simplified: $4n - 12 + \frac{1}{2}n - 9 = \frac{9}{2}n - 21$, so the constant term is $-21$.
        <br><i>The false ones:</i> $\frac{n}{2} = \frac{1}{2}n$, so its coefficient is $\frac{1}{2}$, not 2. The simplified coefficient of $n$ is $4 + \frac{1}{2} = 4\frac{1}{2}$, not 5.`
    },
    {
      id: 'AT1-C2', topic: 'AT1', type: 'multi', level: 'stretch',
      stem: R`Which <b>TWO</b> statements are correct?`,
      choices: [
        R`$2 + 3 = 7$ is an equation, even though it is false.`,
        R`The number 5 by itself is an expression.`,
        R`$x + 3 > 7$ is an equation, because it has a variable and two sides.`,
        R`An expression such as $2x + 1$ can be true or false.`,
        R`$3(x + 1) = 3x + 3$ is an expression, not an equation, because it is true for every value of $x$.`
      ], answer: [0, 1], answerText: 'A and B',
      hint: R`What makes something an equation: a variable, or an equals sign? Can a number sentence be an equation and still be false?`,
      explain: R`An equation is two expressions joined by an equals sign. It makes a claim, and the claim can be false: $2 + 3 = 7$ is a (false) equation. An expression can be as small as a single number or letter, so 5 is an expression.
        <br><i>The false ones:</i> $x + 3 > 7$ is an inequality. An expression names a value; it makes no claim, so it is never true or false. $3(x + 1) = 3x + 3$ has an equals sign, so it is an equation (one that is true for every $x$).`,
      discuss: R`Many children read "=" as "the answer comes next." What would they say about $7 = 2 + 5$, and how does choice A help?`
    },

    /* AT2 Simplifying and evaluating expressions */
    {
      id: 'AT2-C1', topic: 'AT2', type: 'mc', level: 'hard',
      stem: R`Which expression is equivalent to $2(3x - 4) - 3(x - 2) - (x + 1)$?`,
      choices: [R`$2x - 15$`, R`$4x - 3$`, R`$2x - 1$`, R`$2x - 3$`], answer: 3, answerText: R`D ($2x - 3$)`,
      hint: R`Distribute one group at a time. Treat each minus sign in front of a group as multiplying by a negative number.`,
      explain: R`$2(3x - 4) = 6x - 8$, $\;-3(x - 2) = -3x + 6$, and $-(x + 1) = -x - 1$. Adding: $6x - 3x - x = 2x$ and $-8 + 6 - 1 = -3$, so the result is $2x - 3$.
        <br><i>The traps:</i> $2x - 15$ comes from $-3 \times (-2) = -6$; $4x - 3$ from $-(x + 1) = +x - 1$; $2x - 1$ from $-(x + 1) = -x + 1$.`
    },
    {
      id: 'AT2-C2', topic: 'AT2', type: 'num', level: 'hard',
      stem: R`What is the value of $(a - b)^2 - ab$ when $a = -2$ and $b = 3$?`,
      answer: 31, answerText: '31',
      hint: R`Put each substituted number in parentheses, especially the negative one.`,
      explain: R`$a - b = -2 - 3 = -5$, so $(a - b)^2 = 25$. $ab = (-2)(3) = -6$, so $-ab = +6$. The value is $25 + 6 = 31$.
        <br><i>The traps:</i> $(-5)^2$ written as $-25$ (gives $-19$), and subtracting 6 instead of adding it (gives 19).`
    },

    /* AT3 Translating, formulas, and variables */
    {
      id: 'AT3-C1', topic: 'AT3', type: 'num', level: 'hard',
      stem: R`Six more than half of a number is equal to 4 less than the number. What is the number?`,
      answer: 20, answerText: '20',
      hint: R`Write each side of the sentence as its own expression first. Then test your equation with a number before you solve it.`,
      explain: R`"Six more than half of a number" is $\frac{n}{2} + 6$; "4 less than the number" is $n - 4$. So $\frac{n}{2} + 6 = n - 4$. Subtract $\frac{n}{2}$ and add 4: $10 = \frac{n}{2}$, so $n = 20$.
        <br>Check: half of 20 is 10, and 6 more is 16; 4 less than 20 is 16.
        <br><i>The trap:</i> writing "4 less than the number" as $4 - n$.`
    },
    {
      id: 'AT3-C2', topic: 'AT3', type: 'mc', level: 'hard',
      stem: R`A phone plan costs \$20 a month and includes 200 text messages. Each text after the first 200 costs \$0.10. Which expression gives the monthly cost, in dollars, for $t$ texts when $t$ is greater than 200?`,
      choices: [R`$20 + 0.10t$`, R`$20 + 0.10(t - 200)$`, R`$0.10(t - 200)$`, R`$20 + 0.10(200 - t)$`], answer: 1, answerText: 'B',
      hint: R`Test one value. If someone sends 250 texts, what should the bill be?`,
      explain: R`Only the texts beyond 200 cost extra, and there are $t - 200$ of them. So the cost is $20 + 0.10(t - 200)$. For 250 texts: $20 + 0.10 \times 50 = 25$ dollars.
        <br><i>The traps:</i> A charges for all $t$ texts (\$45 for 250). C leaves out the monthly \$20. D gives less than \$20 whenever $t > 200$.`
    },
    {
      id: 'AT3-C3', topic: 'AT3', type: 'num', level: 'hard',
      stem: R`Marta is 3 times as old as her son. In 14 years, she will be twice as old as her son. How old is Marta now?`,
      answer: 42, answerText: '42',
      hint: R`Let $s$ be the son's age now. Write both of their ages 14 years from now.`,
      explain: R`Now: son $s$, Marta $3s$. In 14 years: son $s + 14$, Marta $3s + 14$. So $3s + 14 = 2(s + 14) = 2s + 28$, which gives $s = 14$. Marta is $3 \times 14 = 42$.
        <br>Check: in 14 years they will be 28 and 56, and 56 is twice 28.
        <br><i>The trap:</i> adding 14 to Marta's age but not the son's.`
    },

    /* AT4 Solving linear equations and inequalities */
    {
      id: 'AT4-C1', topic: 'AT4', type: 'num', level: 'stretch',
      stem: R`What value of $x$ makes this equation true?
        $$\frac{x + 3}{4} - \frac{x - 1}{6} = 2$$`,
      answer: 13, answerText: '13',
      hint: R`Multiply every term by 12 to clear the fractions. Watch the minus sign in front of the second fraction.`,
      explain: R`Multiply each term by 12: $3(x + 3) - 2(x - 1) = 24$. Distribute: $3x + 9 - 2x + 2 = 24$, so $x + 11 = 24$ and $x = 13$.
        <br>Check: $\frac{16}{4} - \frac{12}{6} = 4 - 2 = 2$.
        <br><i>The trap:</i> $-2(x - 1)$ written as $-2x - 2$, which gives $x = 17$.`
    },
    {
      id: 'AT4-C2', topic: 'AT4', type: 'num', level: 'hard',
      stem: R`Gym A charges a \$40 joining fee plus \$25 a month. Gym B has no joining fee and charges \$32 a month. What is the greatest whole number of months for which a membership at Gym B costs less than a membership at Gym A?`,
      answer: 5, answerText: '5 months',
      hint: R`Write the inequality "Gym B costs less than Gym A," solve it, and then decide what the decimal means for whole months.`,
      explain: R`For $m$ months: Gym B costs $32m$ and Gym A costs $40 + 25m$. We need $32m < 40 + 25m$, so $7m < 40$ and $m < 5\frac{5}{7}$. The greatest whole number is 5.
        <br>Check: at 5 months, B is \$160 and A is \$165. At 6 months, B is \$192 and A is \$190.
        <br><i>The trap:</i> rounding $5.71$ up to 6.`
    },
    {
      id: 'AT4-C3', topic: 'AT4', type: 'multi', level: 'hard',
      stem: R`Select <b>all</b> that apply. Which values of $x$ make <i>both</i> of these inequalities true?
        $$2x - 3 < 9 \qquad\text{and}\qquad 5 - x \le 7$$`,
      choices: [R`$-3$`, R`$-2$`, R`$0$`, R`$5.5$`, R`$6$`], answer: [1, 2, 3], answerText: 'B, C, D',
      hint: R`Solve each inequality on its own. Watch for the sign flip when you divide by a negative, and for which endpoint is included.`,
      explain: R`$2x - 3 < 9$ gives $2x < 12$, so $x < 6$. $5 - x \le 7$ gives $-x \le 2$; dividing by $-1$ flips the sign, so $x \ge -2$. Both are true when $-2 \le x < 6$: that includes $-2$, 0, and 5.5.
        <br><i>The traps:</i> 6 fails the first inequality ($9 < 9$ is false). $-3$ fails the second ($8 \le 7$ is false); forgetting the sign flip makes $x \le -2$, which would wrongly let $-3$ in and keep 0 out.`
    },

    /* AT5 Linear relationships in equations, tables, and graphs */
    {
      id: 'AT5-C1', topic: 'AT5', type: 'mc', level: 'hard',
      stem: R`Three candles burn down at steady rates, and all three are lit at the same time.
        <ul class="plain">
          <li><b>Candle A:</b> its height, in centimeters, after $t$ hours is $h = 20 - 1.5t$.</li>
          <li><b>Candle B:</b> <table class="q-table"><tr><th>Hours, $t$</th><td>0</td><td>2</td><td>4</td></tr><tr><th>Height (cm), $h$</th><td>24</td><td>20</td><td>16</td></tr></table></li>
          <li><b>Candle C:</b> it is 18 cm tall when it is lit and 12 cm tall 3 hours later.</li>
        </ul>
        Which candle burns out first, and which burns out last?`,
      choices: ['Candle B first, Candle A last', 'Candle A first, Candle B last', 'Candle C first, Candle B last', 'Candle C first, Candle A last'],
      answer: 3, answerText: 'D (C first, A last)',
      hint: R`For each candle, find the starting height and how many centimeters it loses each hour. Then: how many hours until the height is 0?`,
      explain: R`A starts at 20 cm and loses 1.5 cm an hour: $20 \div 1.5 = 13\frac{1}{3}$ hours. B starts at 24 cm and loses 2 cm an hour: 12 hours. C starts at 18 cm and loses $6 \div 3 = 2$ cm an hour: 9 hours. So C burns out first and A lasts longest.
        <br><i>The trap:</i> choosing B as the last one because it starts tallest (choice C). B burns faster than A.`
    },
    {
      id: 'AT5-C2', topic: 'AT5', type: 'num', level: 'hard',
      stem: R`The table shows three pairs of values from a linear relationship. What is the value of $y$ when $x = 0$?
        <table class="q-table"><tr><th>$x$</th><td>3</td><td>7</td><td>15</td></tr><tr><th>$y$</th><td>11</td><td>21</td><td>41</td></tr></table>`,
      answer: 3.5, answerText: '3.5',
      hint: R`The $x$-values do not go up by 1. How much does $y$ change for each increase of 1 in $x$?`,
      explain: R`From $x = 3$ to $x = 7$, $x$ goes up 4 and $y$ goes up 10, so $y$ goes up $2.5$ for each 1. (From 7 to 15: up 8 and up 20, the same rate.) Going back 3 from $x = 3$ to $x = 0$: $11 - 3 \times 2.5 = 3.5$. The equation is $y = 2.5x + 3.5$.
        <br><i>The trap:</i> reading the slope as 10 because $y$ goes up 10 from one column to the next, which gives $-19$.`
    },
    {
      id: 'AT5-C3', topic: 'AT5', type: 'num', level: 'hard',
      stem: R`A line passes through the points $(-2, 9)$ and $(6, -3)$. At what value of $x$ does the line cross the $x$-axis?`,
      answer: 4, answerText: R`4 (the point $(4, 0)$)`,
      hint: R`Find how much $y$ drops each time $x$ goes up 1. Then count steps from a point you know until $y$ reaches 0.`,
      explain: R`From $x = -2$ to $x = 6$, $x$ goes up 8 and $y$ goes down 12, so the slope is $-\frac{12}{8} = -\frac{3}{2}$. Starting at $(6, -3)$, $y$ must go up 3 to reach 0, which means $x$ goes <i>down</i> 2. So the line crosses at $x = 4$. (The equation is $y = -\frac{3}{2}x + 6$.)`
    },

    /* AT6 Patterns and function rules */
    {
      id: 'AT6-C1', topic: 'AT6', type: 'mc', level: 'hard',
      stem: R`Pattern P begins $2, 5, 8, 11, \ldots$ and adds 3 each time. Pattern Q begins $7, 16, 25, 34, \ldots$ and adds 9 each time. Which rule gives each term of Q from the term of P in the same position?`,
      choices: [R`$Q = 3P + 1$`, R`$Q = P + 5$`, R`$Q = 4P - 1$`, R`$Q = 2P + 3$`], answer: 0, answerText: R`A ($Q = 3P + 1$)`,
      hint: R`Every choice works for the first pair, $2 \to 7$. Test the second and third pairs.`,
      explain: R`$3 \times 2 + 1 = 7$, $3 \times 5 + 1 = 16$, $3 \times 8 + 1 = 25$, $3 \times 11 + 1 = 34$. The multiplier has to be 3 because Q grows by 9 each time P grows by 3.
        <br><i>The traps:</i> each of the other rules turns 2 into 7 but fails on the next pair: $5 + 5 = 10$, $4 \times 5 - 1 = 19$, $2 \times 5 + 3 = 13$.`,
      discuss: R`Why is checking a rule on one pair never enough? How many pairs are enough if you know both patterns add the same amount each time?`
    },
    {
      id: 'AT6-C2', topic: 'AT6', type: 'mc', level: 'stretch',
      stem: R`Kira notices this pattern:
        <div class="work">$1 \times 3 = 2^2 - 1$<br>$2 \times 4 = 3^2 - 1$<br>$3 \times 5 = 4^2 - 1$</div>
        Which choice states her pattern for every whole number $n$ and uses it correctly to find $49 \times 51$?`,
      choices: [
        R`$n(n + 2) = n^2 - 1$, so $49 \times 51 = 2{,}400$`,
        R`$n(n + 2) = (n + 2)^2 - 1$, so $49 \times 51 = 2{,}600$`,
        R`$(n + 1)(n + 3) = n^2 - 1$, so $49 \times 51 = 2{,}303$`,
        R`$n(n + 2) = (n + 1)^2 - 1$, so $49 \times 51 = 2{,}499$`
      ], answer: 3, answerText: 'D',
      hint: R`In each line, how is the squared number related to the two numbers being multiplied?`,
      explain: R`The squared number is always the number halfway between the two factors, which is $n + 1$ when the factors are $n$ and $n + 2$. So $n(n + 2) = (n + 1)^2 - 1$. With $n = 49$: $49 \times 51 = 50^2 - 1 = 2{,}499$.
        <br>Why it always works: $n(n + 2) = n^2 + 2n$ and $(n + 1)^2 - 1 = n^2 + 2n + 1 - 1 = n^2 + 2n$.
        <br><i>The traps:</i> the other three equations fail even for $n = 1$.`,
      discuss: R`Draw an $n$-by-$(n + 2)$ rectangle of tiles. How can you cut off a strip and move it to make an $(n + 1)$-by-$(n + 1)$ square with one tile missing?`
    },
    {
      id: 'AT6-C3', topic: 'AT6', type: 'num', level: 'hard',
      stem: R`The pattern $2, 6, 12, 20, 30, \ldots$ continues in the same way. Which term of the pattern is 156? (For example, 12 is the 3rd term.)`,
      answer: 12, answerText: 'the 12th term',
      hint: R`Look at the differences between terms, or try writing each term as a product of two whole numbers.`,
      explain: R`The terms are $1 \times 2$, $2 \times 3$, $3 \times 4$, $4 \times 5$, $5 \times 6$, so the $n$th term is $n(n + 1)$. Since $156 = 12 \times 13$, it is the 12th term.
        <br>Another route: the differences are 4, 6, 8, 10, ..., so you can keep adding the next even number until you reach 156.`
    },

    /* ======================= GEOMETRY AND MEASUREMENT ======================= */

    /* GM1 Lines, rays, segments, and angles */
    {
      id: 'GM1-C1', topic: 'GM1', type: 'num', level: 'hard',
      stem: R`In the figure, line $\ell$ is parallel to line $m$. What is the value of $x$?`,
      figure: { type: 'svg', alt: 'Two horizontal parallel lines, l on top and m below, crossed by a line that slants up to the right. At the top crossing, the angle below line l and to the right of the slanted line is labeled 3x plus 10 degrees. At the bottom crossing, the angle above line m and to the right of the slanted line is labeled 2x minus 5 degrees.',
        svg: '<svg viewBox="0 0 400 220" xmlns="http://www.w3.org/2000/svg"><line x1="20" y1="60" x2="370" y2="60"/><line x1="20" y1="160" x2="370" y2="160"/><line class="m" x1="154.7" y1="200" x2="238.7" y2="20"/><path class="thin" d="M240 60 A20 20 0 0 1 211.5 78.1"/><path class="thin" d="M195.4 160 A22 22 0 0 0 182.7 140.1"/><text x="380" y="65">ℓ</text><text x="380" y="165">m</text><text class="up" x="246" y="96" font-size="15">(3x + 10)°</text><text class="up" x="204" y="150" font-size="15">(2x − 5)°</text></svg>' },
      answer: 35, answerText: R`35 (the angles are $115^\circ$ and $65^\circ$)`,
      hint: R`Both marked angles are between the parallel lines and on the same side of the slanted line. Are they equal, or do they add to something?`,
      explain: R`The marked angles are same-side interior angles, so they add to $180^\circ$: $(3x + 10) + (2x - 5) = 180$, so $5x + 5 = 180$ and $x = 35$. The angles are $115^\circ$ and $65^\circ$, which matches the picture: one obtuse, one acute.
        <br><i>The trap:</i> setting the angles equal gives $x = -15$ and an angle of $-35^\circ$, which is impossible. That is a sign the angles were not supposed to be equal.`,
      discuss: R`Slide the top line down onto the bottom one. Where does the $115^\circ$ angle land, and why does that show the two angles make a straight angle?`
    },
    {
      id: 'GM1-C2', topic: 'GM1', type: 'multi', level: 'stretch',
      stem: R`Which <b>TWO</b> statements are always true?`,
      choices: [
        R`In a plane, two lines that are both perpendicular to the same line are parallel to each other.`,
        R`Two rays with a common endpoint always form an angle that measures less than $180^\circ$.`,
        R`If two angles are supplementary, at least one of them is not acute.`,
        R`Two lines that never intersect must be parallel.`,
        R`An acute angle and an obtuse angle are always supplementary.`
      ], answer: [0, 2], answerText: 'A and C',
      hint: R`For each statement, try to draw a counterexample. Think in three dimensions too: the edges of a box.`,
      explain: R`A: two lines perpendicular to the same line in a plane both make $90^\circ$ with it, so they never meet. C: if both angles were acute, their sum would be less than $90^\circ + 90^\circ = 180^\circ$.
        <br><i>The false ones:</i> B: two rays pointing in opposite directions form a straight angle, $180^\circ$. D: in space, two edges of a box can miss each other without being parallel (skew lines); "parallel" needs the lines to be in the same plane. E: $30^\circ$ and $100^\circ$ add to $130^\circ$.`,
      discuss: R`Find a pair of skew lines in this classroom.`
    },

    /* GM2 Classifying and composing shapes */
    {
      id: 'GM2-C1', topic: 'GM2', type: 'multi', level: 'stretch',
      stem: R`Select <b>all</b> that apply. A regular hexagon can be cut, with no gaps or overlaps, into which of these sets of pieces?`,
      choices: ['6 congruent equilateral triangles', '2 congruent trapezoids', '3 congruent rhombuses', '4 congruent squares', '2 congruent pentagons', '3 congruent equilateral triangles'],
      answer: [0, 1, 2, 4], answerText: 'A, B, C, E',
      hint: R`Pattern blocks help with the first three. For the others, look at the $120^\circ$ corners of the hexagon: which corners of the pieces could fill them?`,
      explain: R`A: segments from the center to the six vertices. B: one cut between opposite vertices. C: segments from the center to every other vertex (three pattern-block rhombuses). E: one cut through the midpoints of two opposite sides; each half has two hexagon sides, two half-sides, and the cut, so it is a pentagon, and the halves are congruent by symmetry.
        <br><i>Impossible:</i> D: a square's $90^\circ$ corners cannot fill the hexagon's $120^\circ$ corners. F: each $120^\circ$ corner needs two $60^\circ$ triangle corners, so the six corners need 12, but three triangles have only 9 corners.`,
      discuss: R`Which other sets of pattern blocks make a hexagon? Is there a way to cut a regular hexagon into 2 congruent triangles?`
    },
    {
      id: 'GM2-C2', topic: 'GM2', type: 'num', level: 'hard',
      stem: R`A solid is either a prism or a pyramid. It has 7 faces and 15 edges. How many vertices does it have?`,
      answer: 10, answerText: '10 (a pentagonal prism)',
      hint: R`If the base has $n$ sides, how many faces and edges does a pyramid have? A prism?`,
      explain: R`A pyramid with an $n$-sided base has $n + 1$ faces and $2n$ edges; a prism has $n + 2$ faces and $3n$ edges. Seven faces means a hexagonal pyramid (12 edges) or a pentagonal prism (15 edges). With 15 edges it is the pentagonal prism, which has $2 \times 5 = 10$ vertices.
        <br>Check with Euler's formula: $V - E + F = 10 - 15 + 7 = 2$.`
    },

    /* GM3 Nets, surface area, and volume */
    {
      id: 'GM3-C1', topic: 'GM3', type: 'num', level: 'hard',
      stem: R`A block in the shape of a rectangular prism is 4 cm long, 3 cm wide, and 2 cm tall. It is cut into two blocks that are each 2 cm long, 3 cm wide, and 2 cm tall. How many square centimeters greater is the total surface area of the two smaller blocks than the surface area of the original block?`,
      answer: 12, answerText: R`12 cm$^2$`,
      hint: R`You can compute both surface areas, or just ask which faces are new after the cut.`,
      explain: R`The cut makes two new faces, each 3 cm by 2 cm, so the total grows by $2 \times 6 = 12$ square centimeters.
        <br>Check: the original block has $2(4 \cdot 3 + 4 \cdot 2 + 3 \cdot 2) = 52$; each small block has $2(2 \cdot 3 + 2 \cdot 2 + 3 \cdot 2) = 32$, and $2 \times 32 - 52 = 12$.
        <br><i>The trap:</i> expecting no change because the volume did not change.`
    },
    {
      id: 'GM3-C2', topic: 'GM3', type: 'num', level: 'stretch',
      stem: R`A box in the shape of a rectangular prism holds exactly 24 unit cubes, and its length, width, and height are whole numbers. What is the least possible surface area of the box, in square units?`,
      answer: 52, answerText: R`52 (a $2 \times 3 \times 4$ box)`,
      hint: R`List every way to write 24 as a product of three whole numbers. Which box is closest to a cube?`,
      explain: R`The boxes are $1 \times 1 \times 24$ (98), $1 \times 2 \times 12$ (76), $1 \times 3 \times 8$ (70), $1 \times 4 \times 6$ (68), $2 \times 2 \times 6$ (56), and $2 \times 3 \times 4$, with surface area $2(6 + 8 + 12) = 52$. The least is 52.`,
      discuss: R`Same volume, different surface area. Why do cereal companies not use the box with the least cardboard?`
    },

    /* GM4 Perimeter and area; how they change */
    {
      id: 'GM4-C1', topic: 'GM4', type: 'num', level: 'hard',
      stem: R`Square $ABCD$ has sides 12 cm long. Point $M$ is the midpoint of side $AB$, and point $N$ is the midpoint of side $BC$. What is the area of triangle $DMN$, in square centimeters?`,
      figure: { type: 'svg', alt: 'Square ABCD with A at the top left, B at the top right, C at the bottom right, and D at the bottom left. M is the midpoint of the top side AB and N is the midpoint of the right side BC. Triangle DMN is shaded.',
        svg: '<svg viewBox="0 0 320 300" xmlns="http://www.w3.org/2000/svg"><polygon class="fa" points="40,260 160,20 280,140"/><rect x="40" y="20" width="240" height="240"/><circle class="pt" cx="160" cy="20" r="3.5"/><circle class="pt" cx="280" cy="140" r="3.5"/><text x="24" y="18">A</text><text x="286" y="18">B</text><text x="286" y="276">C</text><text x="22" y="276">D</text><text x="154" y="14">M</text><text x="290" y="146">N</text><text class="up" x="160" y="286" text-anchor="middle" font-size="14">12 cm</text></svg>' },
      answer: 54, answerText: R`54 cm$^2$`,
      hint: R`You do not need the triangle's base and height. What could you subtract from the square?`,
      explain: R`The square has area 144. Three right triangles surround triangle $DMN$: $AMD$ with legs 6 and 12 (area 36), $MBN$ with legs 6 and 6 (area 18), and $NCD$ with legs 6 and 12 (area 36). So $DMN$ has area $144 - 36 - 18 - 36 = 54$.`,
      discuss: R`What fraction of the square is the shaded triangle? Would that fraction change if the square were 10 cm on a side?`
    },
    {
      id: 'GM4-C2', topic: 'GM4', type: 'mc', level: 'hard',
      stem: R`The length of a rectangle is increased by 20%, and its width is decreased by 20%. How does the area of the new rectangle compare with the area of the original rectangle?`,
      choices: ['The new area is 4% less.', 'The new area is 4% greater.', 'The two areas are equal.', 'The new area is 40% less.'], answer: 0, answerText: 'A (4% less)',
      hint: R`Try it on a 10-by-10 square.`,
      explain: R`The new area is $1.2 \times 0.8 = 0.96$ times the old one, which is 4% less. With a 10-by-10 square: the new rectangle is 12 by 8, and $96 < 100$.
        <br><i>The trap:</i> "plus 20% and minus 20% cancel." The 20% taken off the width is taken from a rectangle that is already longer.`
    },
    {
      id: 'GM4-C3', topic: 'GM4', type: 'num', level: 'stretch',
      stem: R`A rectangle is split into four smaller rectangles by one vertical segment and one horizontal segment. The areas of three of the smaller rectangles are shown, in square units. What is the area of the fourth rectangle? (Figure not drawn to scale)`,
      figure: { type: 'svg', alt: 'A rectangle split into four smaller rectangles by one vertical and one horizontal segment. The upper left rectangle is labeled 12, the upper right 18, the lower left 30, and the lower right has a question mark. Not drawn to scale.',
        svg: '<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg"><rect x="30" y="15" width="260" height="170"/><line x1="140" y1="15" x2="140" y2="185"/><line x1="30" y1="80" x2="290" y2="80"/><text class="up" x="85" y="53" text-anchor="middle">12</text><text class="up" x="215" y="53" text-anchor="middle">18</text><text class="up" x="85" y="138" text-anchor="middle">30</text><text class="up" x="215" y="138" text-anchor="middle">?</text></svg>' },
      answer: 45, answerText: '45 square units',
      hint: R`The two top rectangles have the same height. How do their widths compare? The same is true of the two bottom rectangles.`,
      explain: R`The top rectangles share a height, so their widths are in the ratio $12 : 18 = 2 : 3$. The bottom rectangles share a height and have the same two widths, so their areas are also in the ratio $2 : 3$. So the fourth area is $30 \times \frac{3}{2} = 45$.
        <br>Another route: $12 \times ? = 18 \times 30$, because both products are (left width)(right width)(top height)(bottom height).`,
      discuss: R`Can you find actual side lengths that give these areas? How many different sets of side lengths are there?`
    },

    /* GM5 The coordinate plane */
    {
      id: 'GM5-C1', topic: 'GM5', type: 'multi', level: 'stretch',
      stem: R`Select <b>all</b> that apply. The points $A(-1, 1)$ and $B(3, 1)$ are two vertices of a square. Which points could be another vertex of the square?`,
      choices: [R`$(3, 5)$`, R`$(1, 3)$`, R`$(-1, -3)$`, R`$(3, 4)$`, R`$(1, 1)$`], answer: [0, 1, 2], answerText: 'A, B, C',
      hint: R`Segment $AB$ could be a side of the square, or it could be a diagonal.`,
      explain: R`If $AB$ is a side (length 4), the square sits above it, with vertices $(-1, 5)$ and $(3, 5)$, or below it, with $(-1, -3)$ and $(3, -3)$. If $AB$ is a diagonal, the center is $(1, 1)$ and the other two vertices are 2 units straight up and down from it: $(1, 3)$ and $(1, -1)$.
        <br><i>The false ones:</i> $(3, 4)$ would make a side of length 3 next to a side of length 4. $(1, 1)$ is the center of one of the squares, not a vertex.`
    },
    {
      id: 'GM5-C2', topic: 'GM5', type: 'num', level: 'hard',
      stem: R`A quadrilateral has vertices at $(-4, 3)$, $(2, 3)$, $(5, -2)$, and $(-4, -2)$. What is its area, in square units?`,
      answer: 37.5, answerText: '37.5 square units',
      hint: R`Plot the points. Which sides are horizontal? What kind of quadrilateral is it?`,
      explain: R`The top side runs from $x = -4$ to $x = 2$ (length 6) and the bottom side from $x = -4$ to $x = 5$ (length 9). Both are horizontal, so the shape is a trapezoid with height $3 - (-2) = 5$. Area $= \frac{1}{2} \times 5 \times (6 + 9) = 37.5$.
        <br>Or: a 6-by-5 rectangle (30) plus a right triangle with legs 3 and 5 (7.5).
        <br><i>The trap:</i> finding a length across the $y$-axis by subtracting the wrong way, such as $2 - 4 = -2$ for the top side.`
    },

    /* GM6 Measurement */
    {
      id: 'GM6-C1', topic: 'GM6', type: 'num', level: 'hard',
      stem: R`A leaky faucet drips 1 cup of water every 3 minutes. At this rate, how many gallons of water does it drip in one day?`,
      answer: 30, answerText: '30 gallons',
      hint: R`2 cups make a pint, 2 pints make a quart, and 4 quarts make a gallon. How many minutes are in a day?`,
      explain: R`One day is $24 \times 60 = 1{,}440$ minutes, so the faucet drips $1{,}440 \div 3 = 480$ cups. A gallon is $4 \times 2 \times 2 = 16$ cups, so that is $480 \div 16 = 30$ gallons.`
    },
    {
      id: 'GM6-C2', topic: 'GM6', type: 'num', level: 'hard',
      stem: R`A flight leaves Chicago at 10:45 a.m. Chicago time and lands in Boston at 2:10 p.m. Boston time. Clocks in Boston are 1 hour ahead of clocks in Chicago. How many minutes long is the flight?`,
      answer: 145, answerText: '145 minutes (2 hours 25 minutes)',
      hint: R`Put both times on the same clock first.`,
      explain: R`10:45 a.m. in Chicago is 11:45 a.m. in Boston. From 11:45 a.m. to 12:00 is 15 minutes, from 12:00 to 2:00 p.m. is 120 minutes, and then 10 more: $15 + 120 + 10 = 145$ minutes.
        <br><i>The traps:</i> ignoring the time zones (205 minutes) or moving the hour the wrong way (265 minutes).`
    },

    /* ======================= DATA, STATISTICS, AND PROBABILITY ======================= */

    /* DSP1 Statistical questions and describing data */
    {
      id: 'DSP1-C1', topic: 'DSP1', type: 'mc', level: 'hard',
      stem: R`A data set of 9 values has a mean of 20 and a median of 14. Which statement best describes the data?`,
      choices: [
        'The data are probably skewed to the right: a few large values pull the mean above the median.',
        'The data are probably skewed to the left: a few small values pull the mean above the median.',
        'The data are probably symmetric, because both measures of center are in the middle of the data.',
        'Nothing can be said about the shape, because only 9 values are given.'
      ], answer: 0, answerText: 'A',
      hint: R`Which measure of center gets pulled by a few extreme values? Which way was it pulled here?`,
      explain: R`The median, 14, is the middle value and ignores how far out the extremes are. The mean, 20, is well above it, so some values far above the rest are pulling the mean up. A long tail to the right is what "skewed to the right" means.
        <br><i>The trap:</i> choice B gets the direction backward: small values would pull the mean <i>below</i> the median.`
    },
    {
      id: 'DSP1-C2', topic: 'DSP1', type: 'mc', level: 'hard',
      stem: R`Which of these data sets would most likely have a distribution that is skewed to the right?`,
      choices: [
        'The scores on a very easy test',
        'The heights of all the adult women in a large city',
        "The ages of everyone at a 6-year-old's birthday party",
        'The last digits of the phone numbers in a phone book'
      ], answer: 2, answerText: 'C',
      hint: R`Sketch a quick picture of each: where do most of the values pile up, and where is the long tail?`,
      explain: R`At the party most of the ages pile up around 6, with a few much larger values for the adults: a long tail to the right.
        <br><i>The others:</i> scores on an easy test pile up near the top with a tail of low scores, which is skewed to the left. Adult heights are roughly symmetric. Last digits are spread about evenly over 0 through 9 (uniform).`,
      discuss: R`Name a data set from your own life that would be skewed to the left.`
    },

    /* DSP2 Mean, median, mode, and range */
    {
      id: 'DSP2-C1', topic: 'DSP2', type: 'num', level: 'hard',
      stem: R`Class A has 20 students, and their mean test score is 78. Class B has 30 students, and their mean score is 88. What is the mean score of all 50 students?`,
      answer: 84, answerText: '84',
      hint: R`Find each class's total points first.`,
      explain: R`Class A's scores add to $20 \times 78 = 1{,}560$ and Class B's to $30 \times 88 = 2{,}640$. All 50 scores add to $4{,}200$, and $4{,}200 \div 50 = 84$.
        <br><i>The trap:</i> averaging the two means to get 83. That would be right only if the classes were the same size; the bigger class pulls the overall mean toward 88.`
    },
    {
      id: 'DSP2-C2', topic: 'DSP2', type: 'num', level: 'hard',
      stem: R`The mean of 8 numbers is 15. One of the numbers is removed, and the mean of the 7 numbers that are left is 14. What number was removed?`,
      answer: 22, answerText: '22',
      hint: R`Means are easier to work with as totals.`,
      explain: R`The 8 numbers add to $8 \times 15 = 120$ and the 7 that are left add to $7 \times 14 = 98$. The removed number is $120 - 98 = 22$.
        <br><i>The trap:</i> answering 1 because the mean went down by 1.`
    },
    {
      id: 'DSP2-C3', topic: 'DSP2', type: 'multi', level: 'stretch',
      stem: R`Class A's test scores have a mean of 72 and a median of 80. Class B's test scores have a mean of 80 and a median of 72. Which <b>TWO</b> statements <i>must</i> be true?`,
      choices: [
        'At least half of the students in Class A scored 80 or higher.',
        'More than half of the students in Class B scored higher than 72.',
        'The total of all the scores in Class B is greater than the total in Class A.',
        'The highest score in Class B is higher than the highest score in Class A.',
        "If the two classes have the same number of students, Class B's total is greater than Class A's."
      ], answer: [0, 4], answerText: 'A and E',
      hint: R`What does a median of 80 promise about how many scores are at or above 80? What does a mean tell you about the total?`,
      explain: R`A: the median is the middle score, so at least half of the scores are at or above it. E: total $=$ mean $\times$ number of students, so with equal class sizes the class with the bigger mean has the bigger total.
        <br><i>The others:</i> B must be <i>false</i>: with a median of 72, at most half of the scores can be above 72. C depends on class sizes (a big Class A could have the bigger total). D can fail: for example, Class A could be 40, 80, 96 and Class B could be 72, 72, 96.`
    },

    /* DSP3 Reading data displays */
    {
      id: 'DSP3-C1', topic: 'DSP3', type: 'multi', level: 'stretch',
      stem: R`The box plots show the test scores of two classes. Class A has 20 students and Class B has 40 students. Select <b>all</b> of the statements that are supported by the box plots.`,
      figure: { type: 'box', range: [40, 100], step: 10, xlabel: 'Test score',
        series: [{ label: 'Class A', min: 50, q1: 65, med: 75, q3: 85, max: 95 }, { label: 'Class B', min: 55, q1: 70, med: 75, q3: 80, max: 100 }],
        alt: 'Two box plots on a scale from 40 to 100. Class A: minimum 50, first quartile 65, median 75, third quartile 85, maximum 95. Class B: minimum 55, first quartile 70, median 75, third quartile 80, maximum 100.' },
      choices: [
        'The two classes have the same median score.',
        "The middle half of Class A's scores is spread over a wider interval than the middle half of Class B's scores.",
        "Class B's scores have a greater range than Class A's scores.",
        'About twice as many students in Class B as in Class A scored 75 or higher.',
        'About the same number of students in each class scored below 65.'
      ], answer: [0, 1, 3], answerText: 'A, B, D',
      hint: R`Each section of a box plot holds about one fourth of a class, but these classes are different sizes.`,
      explain: R`A: both medians are 75. B: the boxes run from 65 to 85 (20 points) and from 70 to 80 (10 points). D: about half of each class scored 75 or higher, which is about 10 students in A and about 20 in B.
        <br><i>Not supported:</i> C: both ranges are 45 ($95 - 50$ and $100 - 55$). E: in Class A, about a fourth of the class (5 students) scored below 65, but Class B's box plot does not show where 65 falls in its lowest quarter, so its count could be anywhere from 0 to about 10.`
    },
    {
      id: 'DSP3-C2', topic: 'DSP3', type: 'mc', level: 'hard', task: [6, 7],
      stem: R`The bar graph shows the number of books sold at a school's fall and spring book fairs. Jamal says, "The spring fair sold twice as many books as the fall fair, because its bar is twice as tall." Which response is best?`,
      figure: { type: 'rawsvg', alt: 'Bar graph titled books sold. The vertical axis starts at 100, not 0, and is marked 100, 110, 120, 130, 140, 150. The Fall bar reaches 120 and the Spring bar reaches 140, so the Spring bar is drawn twice as tall as the Fall bar.',
        svg: '<svg class="fig" viewBox="0 0 340 260" xmlns="http://www.w3.org/2000/svg"><line class="grid" x1="60" y1="214" x2="320" y2="214"/><line class="grid" x1="60" y1="174" x2="320" y2="174"/><line class="grid" x1="60" y1="134" x2="320" y2="134"/><line class="grid" x1="60" y1="94" x2="320" y2="94"/><line class="grid" x1="60" y1="54" x2="320" y2="54"/><line class="grid" x1="60" y1="14" x2="320" y2="14"/><text class="tick" x="54" y="218" text-anchor="end">100</text><text class="tick" x="54" y="178" text-anchor="end">110</text><text class="tick" x="54" y="138" text-anchor="end">120</text><text class="tick" x="54" y="98" text-anchor="end">130</text><text class="tick" x="54" y="58" text-anchor="end">140</text><text class="tick" x="54" y="18" text-anchor="end">150</text><rect class="bar" x="100" y="134" width="70" height="80"/><rect class="bar" x="215" y="54" width="70" height="160"/><line class="axis" x1="60" y1="214" x2="320" y2="214"/><line class="axis" x1="60" y1="14" x2="60" y2="214"/><text class="tick" x="135" y="232" text-anchor="middle">Fall</text><text class="tick" x="250" y="232" text-anchor="middle">Spring</text><text class="alab" transform="translate(14 114) rotate(-90)" text-anchor="middle">Books sold</text></svg>' },
      choices: [
        'Jamal is right: the height of a bar always shows how many books were sold.',
        'Jamal is wrong: the spring fair sold 40 books and the fall fair sold 20 books, so the spring fair sold 20 more.',
        'Jamal is wrong because bar graphs can only show one amount at a time, not compare two.',
        'The scale starts at 100, not 0. The fall fair sold 120 books and the spring fair sold 140, so the spring fair sold 20 more, about 17% more, not twice as many.'
      ], answer: 3, answerText: 'D',
      hint: R`Read the numbers on the vertical axis. Where does the axis start?`,
      explain: R`The bars start at 100, so their heights show only the amount above 100: 20 and 40. The actual sales are 120 and 140. Spring sold 20 more books, and $\frac{20}{120} \approx 17\%$ more, not twice as many.
        <br><i>The trap:</i> choice B notices that something is off but reads the heights above 100 as the totals.`,
      discuss: R`When is it reasonable to start an axis somewhere other than 0? How would you redraw this graph so it does not mislead?`
    },

    /* DSP4 Constructing and choosing displays */
    {
      id: 'DSP4-C1', topic: 'DSP4', type: 'multi', level: 'hard', task: [5],
      stem: R`Twenty-five students took a quiz scored from 0 to 20 points. Select <b>all</b> of the displays from which you could find the <i>exact</i> mean score.`,
      choices: ['A dot plot of the 25 scores', 'A box plot of the 25 scores', 'A histogram of the scores with intervals 5 points wide', 'A frequency table that lists each score and how many students earned it', 'A stem-and-leaf plot of the 25 scores'],
      answer: [0, 3, 4], answerText: 'A, D, E',
      hint: R`To find a mean you need the total of all 25 scores. Which displays still show every individual score?`,
      explain: R`The dot plot, the frequency table, and the stem-and-leaf plot all keep every score, so you can add them up and divide by 25.
        <br><i>The others:</i> a box plot shows only five numbers. A histogram shows how many scores fall in each interval, but not which scores they are.`,
      discuss: R`From which of the five displays could you find the exact <i>median</i>? (The box plot joins the list.)`
    },
    {
      id: 'DSP4-C2', topic: 'DSP4', type: 'mc', level: 'hard', task: [5, 6],
      stem: R`A class survey asked, "Which after-school activities do you take part in? Mark all that apply." The results were: sports 60%, music 45%, clubs 30%, none 10%. A student wants to show the results in a circle graph. Which response is best?`,
      choices: [
        'The percents add to 145% because students could mark more than one activity, so the parts do not make up one whole. A bar graph is a better choice.',
        'A circle graph works well because the data are already percents.',
        'A circle graph works if each percent is first divided by 3, because there are three activities.',
        'A line graph is the best choice, because it can show all four percents at once.'
      ], answer: 0, answerText: 'A',
      hint: R`In a circle graph, the parts make one whole. Do these parts?`,
      explain: R`$60 + 45 + 30 + 10 = 145$, so the categories overlap: a student who plays a sport and is in the band is counted twice. A circle graph needs categories that split the group with no overlap. A bar graph can show each percent on its own.
        <br><i>The others:</i> being percents is not enough (B). Dividing by 3 does not make the parts fit (C). A line graph is for change over time (D).`
    },

    /* DSP5 Probability */
    {
      id: 'DSP5-C1', topic: 'DSP5', type: 'mc', level: 'hard',
      stem: R`Two fair number cubes, each with faces numbered 1 through 6, are rolled. What is the probability that the sum of the two numbers is a prime number?`,
      choices: [R`$\frac{7}{18}$`, R`$\frac{5}{12}$`, R`$\frac{5}{11}$`, R`$\frac{1}{2}$`], answer: 1, answerText: R`B ($\frac{5}{12}$)`,
      hint: R`Make the 6-by-6 table of sums. Are the sums from 2 to 12 equally likely?`,
      explain: R`The prime sums are 2, 3, 5, 7, and 11. In the table of 36 equally likely rolls they appear 1, 2, 4, 6, and 2 times, for 15 rolls in all. The probability is $\frac{15}{36} = \frac{5}{12}$.
        <br><i>The traps:</i> $\frac{5}{11}$ treats the 11 possible sums as equally likely (they are not: 7 can happen 6 ways, 2 only 1 way). $\frac{7}{18} = \frac{14}{36}$ misses one of the rolls, often by counting 11 only once.`
    },
    {
      id: 'DSP5-C2', topic: 'DSP5', type: 'mc', level: 'hard',
      stem: R`A teacher will choose 2 of 5 students (Ana, Ben, Cy, Dee, and Eli) at random to be line leaders. What is the probability that Ana is one of the 2 students chosen?`,
      choices: [R`$\frac{1}{10}$`, R`$\frac{1}{5}$`, R`$\frac{2}{5}$`, R`$\frac{1}{2}$`], answer: 2, answerText: R`C ($\frac{2}{5}$)`,
      hint: R`List all the possible pairs. How many are there, and how many of them include Ana?`,
      explain: R`There are 10 pairs: AB, AC, AD, AE, BC, BD, BE, CD, CE, DE. Four of them include Ana, so the probability is $\frac{4}{10} = \frac{2}{5}$. Another way: 2 of the 5 spots are chosen, so each student has a 2 in 5 chance.
        <br><i>The traps:</i> $\frac{1}{5}$ is the chance when only one leader is chosen. $\frac{1}{10}$ is the chance of one particular pair, such as Ana and Ben.`,
      discuss: R`What is the probability that Ana and Ben are both chosen? That neither is chosen?`
    },
    {
      id: 'DSP5-C3', topic: 'DSP5', type: 'num', level: 'stretch',
      stem: R`A 3-digit code is made from the digits 1, 2, 3, 4, and 5, with no digit used more than once. One such code is chosen at random. What is the probability that its digits are in increasing order from left to right, like 245?`,
      answer: 1 / 6, answerText: R`$\frac{1}{6}$`,
      hint: R`How many codes are there in all? Then: for any 3 digits, how many ways can they be ordered, and how many of those orders are increasing?`,
      explain: R`There are $5 \times 4 \times 3 = 60$ codes. Every set of 3 digits can be arranged in $3 \times 2 \times 1 = 6$ orders, and exactly one of them is increasing. So the probability is $\frac{1}{6}$. (Counting directly: there are 10 sets of 3 digits, so 10 increasing codes, and $\frac{10}{60} = \frac{1}{6}$.)`,
      discuss: R`Does the answer change if the digits can be 1 through 9? Why or why not?`
    }
  ];

})();
