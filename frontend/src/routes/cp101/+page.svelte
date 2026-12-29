<script lang="ts">
    import PageHead from '$lib/ui/PageHead.svelte'
    import Reading from '$lib/ui/Reading.svelte'
    import CompetitiveProgrammingHeaderImage from "$lib/assets/resources/CompetitiveProgrammingHeaderImage.webp";
</script>

<PageHead title="CP101" figure="sorting" />

<Reading>

    <p>
        Welcome to <i>CP101</i>, an introduction to what competitive programming is about, and how you can get started with it.
    </p>


    <h2>
        What is Competitive Programming?
    </h2>

    <p>
        Competitive Programming (CP, also known as Informatics) is an activity where participants try to solve well-defined computational problems using code.
        <br/><br/>
        These problems are designed to train and test you in three related areas:
    </p>
    <ol>
        <li><b>Problem solving.</b></li>
        <li><b>Algorithms and data structures</b>, which we apply to solve problems.</li>
        <li><b>Implementation</b>, the process of writing and testing code.</li>
    </ol>

    <p>
        At the heart of CP, naturally, are contests. These require you to write correct and fast programs to a number of problems in a fixed timeframe, varying from around two to five hours.

        Many people participate in competitive programming mostly for the challenge and for the fun of it, but it is also great practice for technical interviews for software jobs, university courses, and general problem solving in the real world.
    </p>
    <div>
        <div>
            <img
                    src={CompetitiveProgrammingHeaderImage} width="2880" height="1620"
                    alt="Competitive Mathematics Workspace"
                    class="w-full h-auto object-cover"
            />
        </div>
        <p>
            <i>Image credit: ireneperezstudio</i>
        </p>
    </div>

    <h2>
        Competitive Programming at UNSW
    </h2>

    <p>
        CPMSoc runs <b>workshops</b> and <b>contests</b> throughout the year, suitable for all experience levels. We are always happy to give advice and help out.
        <br/><br/>
        We also recommend taking <a href="https://www.handbook.unsw.edu.au/undergraduate/courses/2026/COMP4128?year=2026" target="_blank" rel="noreferrer">COMP4128 (Programming Challenges)</a> when you are able to, as having the lecturer and tutors there to help you quickly is very useful.
        <br/><br/>
        The most notable university competition is the <a href="https://icpc.global/" target="_blank" rel="noreferrer">International Collegiate Programming Contest (ICPC)</a>. The contests are five hours long with roughly twelve problems, and you compete in teams of three. Generally there are three stages: the Preliminary, Regionals, and World Finals.
    </p>

    <h2>
        Sample problem
    </h2>

    <p>
        If you’ve already encountered a programming problem, feel free to skip this section.
        <br/><br/>
        To get a sense of the kind of problems you might encounter, consider this example:
    </p>

    <div>
        <p>
            You have bought <span>N</span> identical flowers to arrange into three vases. As an expert in interior design, there are three important rules you must follow:
        </p>

        <ol>
            <li>Every flower must go into one of the vases, since throwing flowers away is wasteful.</li>
            <li>Each vase must contain at least one flower, since an empty vase looks very odd.</li>
            <li>Each vase must contain a different number of flowers, so all the vases look different.</li>
        </ol>

        <p>
            Given a value of <span>N</span>, print a possible way to arrange the flowers, or say that there is no way.
        </p>
    </div>

    <p>
        For this problem, we have to write a program that reads an integer
        <span>N</span> as input, and outputs the number of flowers you want in each vase.
        <br/><br/>
        Go <a href="https://orac2.info/problem/3/" target="_blank" rel="noreferrer">here</a> for the full specifications (including some examples) and a place to submit your code, and see <a href="https://orac2.info/hub/train/aio-statement" target="_blank" rel="noreferrer">this</a> for help reading the statement and solving the problem.
    </p>

    <h2>
        Getting started
    </h2>

    <h3>
        Pick your programming language
    </h3>

    <p>
        A requirement for CP is knowing how to write and run code. If you are just starting out or even completely new, that’s okay – many problems are accessible with only a very basic understanding of programming, and you can learn as you go.
    </p>
    <ol>
        <li><b>C++</b> is the most commonly used language in CP, for its speed and its standard template library.</li>
        <li><b>Python</b> is easy to learn and use, but is slow, and so may not be able to solve certain problems.</li>
    </ol>
    <p>
        Much C code will compile as C++, so if you have only learnt C from UNSW, you can start with that and pick up any extra functionality from C++ as required.
    </p>

    <h3>
        Training and contests
    </h3>

    <p>
        The best way to get started is to start solving some problems. There are many free online training judges and contests available. The most well-known one is <a href="https://codeforces.com/" target="_blank" rel="noreferrer"><b>Codeforces</b></a>, and we recommend these steps to start off with:
    </p>
    <ol>
        <li><b>Solve a really simple problem</b>, like <a href="https://codeforces.com/problemset/problem/977/A" target="_blank" rel="noreferrer"><i>Wrong Subtraction</i></a> (or Vases from earlier, although this isn’t on Codeforces) to get used to reading input and writing output.</li>
        <li><b>Solve more problems</b>, of increasing difficulty. You can search problems by difficulty rating in the <a href="https://codeforces.com/problemset" target="_blank" rel="noreferrer">Problem Set</a>.</li>
        <li><b>Try some contests</b>. The Educational, Division 3 and Division 4 contests are targeted towards beginners.</li>
    </ol>
    <p>
        At the bottom right of many problems is a “Tutorial” button, which brings you to a page with an explanation and solution (usually in C++) for the problem.
    </p>


    <h3>
        Learning algorithms and techniques
    </h3>
    <p>
        There is a huge range of online resources to help you learn about algorithms, data structures and common approaches.
        <br/><br/>
        We recommend following a course such as the <a href="https://usaco.guide/" target="_blank" rel="noreferrer"><i>USACO Guide</i></a>, or a book such as the <a href="https://cses.fi/book/book.pdf" target="_blank" rel="noreferrer"><i>Competitive Programmer’s Handbook</i></a>.
    </p>
</Reading>
