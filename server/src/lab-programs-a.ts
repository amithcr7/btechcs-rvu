// Full lab programs (Part A): Data Structures 1-9 and DBMS 1-11.
// Written in very simple English for B.Tech Semester II students.
// Each entry: algorithm, full runnable program/script, sample input/output, explanation.
export const LAB_PROGRAMS_A: Record<string, { language: string; algorithm: string[]; program: string; sampleInput: string; sampleOutput: string; explanation: string[] }> = {
  "data-structures:1": {
    language: "C",
    algorithm: [
      "Read number n from user.",
      "Factorial: if n is 0 or 1, return 1. This is base case, recursion stops.",
      "Else return n * factorial(n - 1). Function calls itself with smaller n.",
      "Fibonacci: fib(0)=0, fib(1)=1, else fib(n)=fib(n-1)+fib(n-2).",
      "Print factorial and first n Fibonacci numbers.",
    ],
    program: `#include <stdio.h>

// Factorial by recursion: 5! = 5 x 4 x 3 x 2 x 1 = 120
long factorial(int n) {
    if (n <= 1) return 1;              // base case: stop here
    return n * factorial(n - 1);       // recursive call
}

// Fibonacci by recursion: 0, 1, 1, 2, 3, 5, 8, ...
int fibonacci(int n) {
    if (n == 0) return 0;              // base case 1
    if (n == 1) return 1;              // base case 2
    return fibonacci(n - 1) + fibonacci(n - 2);
}

int main() {
    int n, i;
    printf("Enter n: ");
    scanf("%d", &n);

    if (n < 0) {
        printf("Please enter 0 or positive number.\\n");
        return 0;
    }

    printf("Factorial of %d = %ld\\n", n, factorial(n));

    printf("Fibonacci series: ");
    for (i = 0; i < n; i++) {
        printf("%d ", fibonacci(i));
    }
    printf("\\n");
    return 0;
}`,
    sampleInput: `5`,
    sampleOutput: `Enter n: 5
Factorial of 5 = 120
Fibonacci series: 0 1 1 2 3`,
    explanation: [
      "Recursion means a function calls itself. Every call gets a smaller problem.",
      "Base case is very important. Without it, function calls forever and program crashes (stack overflow).",
      "factorial(5) = 5*factorial(4) = 5*4*factorial(3) ... finally 5*4*3*2*1 = 120.",
      "Fibonacci recursion is simple but slow for big n, because same values are calculated many times. Time is about O(2^n).",
    ],
  },
  "data-structures:2": {
    language: "C",
    algorithm: [
      "Keep list in array arr[20] and count n = number of elements.",
      "Insert at position: shift elements right, put new value, n++.",
      "Delete at position: shift elements left, n--.",
      "Search: check elements one by one, print position if found.",
      "Display: print all elements from index 0 to n-1. Repeat menu till exit.",
    ],
    program: `#include <stdio.h>
#define MAX 20
int arr[MAX], n = 0;                    // n = how many elements now

void display() {
    int i;
    if (n == 0) { printf("List is empty.\\n"); return; }
    printf("List: ");
    for (i = 0; i < n; i++) printf("%d ", arr[i]);
    printf("\\n");
}
void insert(int pos, int val) {         // pos starts from 1 for user
    int i;
    if (n == MAX) { printf("List full!\\n"); return; }
    if (pos < 1 || pos > n + 1) { printf("Wrong position.\\n"); return; }
    for (i = n; i >= pos; i--) arr[i] = arr[i - 1];  // shift right
    arr[pos - 1] = val;
    n++;
}
void deletePos(int pos) {
    int i;
    if (pos < 1 || pos > n) { printf("Wrong position.\\n"); return; }
    printf("Deleted %d\\n", arr[pos - 1]);
    for (i = pos - 1; i < n - 1; i++) arr[i] = arr[i + 1]; // shift left
    n--;
}
void search(int val) {
    int i;
    for (i = 0; i < n; i++)
        if (arr[i] == val) { printf("%d found at position %d\\n", val, i + 1); return; }
    printf("%d not found.\\n", val);
}
int main() {
    int choice, pos, val;
    insert(1, 10); insert(2, 20); insert(3, 30);   // starting list
    while (1) {
        printf("\\n1.Insert 2.Delete 3.Search 4.Display 5.Exit\\nChoice: ");
        scanf("%d", &choice);
        if (choice == 5) break;
        else if (choice == 1) { printf("Position and value: "); scanf("%d %d", &pos, &val); insert(pos, val); }
        else if (choice == 2) { printf("Position to delete: "); scanf("%d", &pos); deletePos(pos); }
        else if (choice == 3) { printf("Value to search: "); scanf("%d", &val); search(val); }
        else if (choice == 4) display();
        else printf("Wrong choice.\\n");
    }
    return 0;
}`,
    sampleInput: `4
1
2 15
4
3 20
2 1
4
5`,
    sampleOutput: `1.Insert 2.Delete 3.Search 4.Display 5.Exit
Choice: 4
List: 10 20 30
Choice: 1
Position and value: 2 15
Choice: 4
List: 10 15 20 30
Choice: 3
Value to search: 20
20 found at position 3
Choice: 2
Position to delete: 1
Deleted 10
Choice: 4
List: 15 20 30
Choice: 5`,
    explanation: [
      "Array list keeps elements in continuous memory, so reaching position i is fast: O(1).",
      "Insert/delete in middle is slow, O(n), because other elements must shift.",
      "User position starts at 1, but C array index starts at 0, so we use pos-1.",
      "Always check full list, empty list and wrong position before insert/delete.",
    ],
  },
  "data-structures:3": {
    language: "C",
    algorithm: [
      "Stack is LIFO: Last In, First Out, like plates kept one on another.",
      "top = -1 means stack empty. MAX = 3 means only 3 elements fit.",
      "Push: if top == MAX-1 print Overflow, else top++ and store value.",
      "Pop: if top == -1 print Underflow, else print stack[top] and top--.",
      "Peek shows top element without removing. Display prints top to bottom.",
    ],
    program: `#include <stdio.h>
#define MAX 3
int stack[MAX];
int top = -1;                           // -1 means stack is empty

void push(int val) {
    if (top == MAX - 1) {
        printf("Stack Overflow! Stack is full.\\n");
        return;
    }
    top++;
    stack[top] = val;
    printf("%d pushed.\\n", val);
}
void pop() {
    if (top == -1) {
        printf("Stack Underflow! Stack is empty.\\n");
        return;
    }
    printf("%d popped.\\n", stack[top]);
    top--;
}
void peek() {
    if (top == -1) printf("Stack is empty.\\n");
    else printf("Top element is %d\\n", stack[top]);
}
void display() {
    int i;
    if (top == -1) { printf("Stack is empty.\\n"); return; }
    printf("Stack (top to bottom): ");
    for (i = top; i >= 0; i--) printf("%d ", stack[i]);
    printf("\\n");
}
int main() {
    int choice, val;
    while (1) {
        printf("\\n1.Push 2.Pop 3.Peek 4.Display 5.Exit\\nChoice: ");
        scanf("%d", &choice);
        if (choice == 5) break;
        else if (choice == 1) { printf("Value: "); scanf("%d", &val); push(val); }
        else if (choice == 2) pop();
        else if (choice == 3) peek();
        else if (choice == 4) display();
        else printf("Wrong choice.\\n");
    }
    return 0;
}`,
    sampleInput: `1
10
1
20
1
30
1
40
4
2
3
5`,
    sampleOutput: `Choice: 1
Value: 10
10 pushed.
Choice: 1
Value: 20
20 pushed.
Choice: 1
Value: 30
30 pushed.
Choice: 1
Value: 40
Stack Overflow! Stack is full.
Choice: 4
Stack (top to bottom): 30 20 10
Choice: 2
30 popped.
Choice: 3
Top element is 20
Choice: 5`,
    explanation: [
      "Push and pop happen only at top, so both are O(1) - very fast.",
      "Overflow = push into full stack. Underflow = pop from empty stack. Both must be checked.",
      "Real uses: Undo button, browser Back button, function calls in C program.",
      "MAX is small (3) here only to show overflow easily in lab. Real stack can be bigger.",
    ],
  },

  "data-structures:4": {
    language: "C",
    algorithm: [
      "Queue is FIFO: First In, First Out, like people standing in a ticket line.",
      "Circular queue joins end back to start, so empty places are reused.",
      "Enqueue: if count == MAX print Overflow, else store at rear, rear = (rear+1) % MAX.",
      "Dequeue: if count == 0 print Underflow, else remove front, front = (front+1) % MAX.",
      "count tells how many elements are present. Display from front, count times.",
    ],
    program: `#include <stdio.h>
#define MAX 5
int queue[MAX];
int front = 0, rear = 0, count = 0;     // count = elements present

void enqueue(int val) {
    if (count == MAX) {
        printf("Queue Overflow! Queue is full.\\n");
        return;
    }
    queue[rear] = val;
    rear = (rear + 1) % MAX;            // wrap around to 0
    count++;
    printf("%d added to queue.\\n", val);
}
void dequeue() {
    if (count == 0) {
        printf("Queue Underflow! Queue is empty.\\n");
        return;
    }
    printf("%d removed from queue.\\n", queue[front]);
    front = (front + 1) % MAX;          // wrap around to 0
    count--;
}
void display() {
    int i;
    if (count == 0) { printf("Queue is empty.\\n"); return; }
    printf("Queue (front to rear): ");
    for (i = 0; i < count; i++)
        printf("%d ", queue[(front + i) % MAX]);
    printf("\\nFront = %d\\n", queue[front]);
}
int main() {
    int choice, val;
    while (1) {
        printf("\\n1.Enqueue 2.Dequeue 3.Display 4.Exit\\nChoice: ");
        scanf("%d", &choice);
        if (choice == 4) break;
        else if (choice == 1) { printf("Value: "); scanf("%d", &val); enqueue(val); }
        else if (choice == 2) dequeue();
        else if (choice == 3) display();
        else printf("Wrong choice.\\n");
    }
    return 0;
}`,
    sampleInput: `1
5
1
7
1
9
3
2
3
2
2
2
4`,
    sampleOutput: `Choice: 1
Value: 5
5 added to queue.
Choice: 1
Value: 7
7 added to queue.
Choice: 1
Value: 9
9 added to queue.
Choice: 3
Queue (front to rear): 5 7 9
Front = 5
Choice: 2
5 removed from queue.
Choice: 3
Queue (front to rear): 7 9
Front = 7
Choice: 2
7 removed from queue.
Choice: 2
9 removed from queue.
Choice: 2
Queue Underflow! Queue is empty.
Choice: 4`,
    explanation: [
      "Enqueue adds at rear, dequeue removes from front. Both are O(1).",
      "In normal array queue, places before front become waste. Circular queue reuses them with % MAX.",
      "Example: rear = 4, MAX = 5, next rear = (4+1)%5 = 0. So it comes back to start.",
      "Real uses: printer jobs, CPU task line, ticket booking line, BFS in graphs.",
    ],
  },
  "data-structures:5": {
    language: "C",
    algorithm: [
      "Singly list: each node has data + next pointer. Insert at end, delete by value, traverse.",
      "Doubly list: each node has prev + data + next, so we can go forward and backward.",
      "Circular list: last node next points back to head, so circle never ends.",
      "Create nodes with malloc. Always check malloc success and empty list.",
      "Display each list to prove links are correct. Free deleted node memory.",
    ],
    program: `#include <stdio.h>
#include <stdlib.h>

struct Node { int data; struct Node *next; };              // singly / circular
struct DNode { int data; struct DNode *prev, *next; };     // doubly

struct Node* newNode(int val) {
    struct Node *p = malloc(sizeof(struct Node));
    p->data = val; p->next = NULL;
    return p;
}
void showSingly(struct Node *head) {
    while (head) { printf("%d -> ", head->data); head = head->next; }
    printf("NULL\\n");
}
struct Node* deleteValue(struct Node *head, int val) {
    struct Node *p = head, *prev = NULL;
    while (p && p->data != val) { prev = p; p = p->next; }
    if (!p) { printf("%d not found.\\n", val); return head; }
    if (!prev) head = p->next; else prev->next = p->next;  // skip node
    free(p);
    printf("%d deleted.\\n", val);
    return head;
}
int main() {
    // 1) Singly linked list: 10 -> 20 -> 30, delete 20
    struct Node *head = newNode(10);
    head->next = newNode(20);
    head->next->next = newNode(30);
    printf("Singly: "); showSingly(head);
    head = deleteValue(head, 20);
    printf("After delete: "); showSingly(head);

    // 2) Doubly linked list: 1 <-> 2 <-> 3
    struct DNode *a = malloc(sizeof(struct DNode));
    struct DNode *b = malloc(sizeof(struct DNode));
    struct DNode *c = malloc(sizeof(struct DNode));
    a->data = 1; a->prev = NULL; a->next = b;
    b->data = 2; b->prev = a;    b->next = c;
    c->data = 3; c->prev = b;    c->next = NULL;
    printf("Doubly forward: ");
    for (struct DNode *p = a; p; p = p->next) printf("%d ", p->data);
    printf("\\nDoubly backward: ");
    for (struct DNode *p = c; p; p = p->prev) printf("%d ", p->data);
    printf("\\n");

    // 3) Circular linked list: 100 -> 200 -> 300 -> back to 100
    struct Node *ring = newNode(100);
    ring->next = newNode(200);
    ring->next->next = newNode(300);
    ring->next->next->next = ring;      // last points to head
    printf("Circular (one round): ");
    struct Node *p = ring;
    do { printf("%d ", p->data); p = p->next; } while (p != ring);
    printf("-> back to %d\\n", ring->data);
    return 0;
}`,
    sampleInput: `(no input - values are fixed in program)`,
    sampleOutput: `Singly: 10 -> 20 -> 30 -> NULL
20 deleted.
After delete: 10 -> 30 -> NULL
Doubly forward: 1 2 3
Doubly backward: 3 2 1
Circular (one round): 100 200 300 -> back to 100`,
    explanation: [
      "Linked list nodes can be anywhere in memory. Each node stores address of next node.",
      "Insert/delete is easy (only change pointers), but searching is O(n) - must walk node by node.",
      "Doubly list uses extra prev pointer, but backward movement and delete become easier.",
      "Circular list is good for round-robin work, example songs playing in loop or CPU time sharing.",
      "In full lab record, add menu version of insert at beginning/end/position using same pointer steps.",
    ],
  },
  "data-structures:6": {
    language: "C",
    algorithm: [
      "Linear search: check every element one by one till key is found or array ends.",
      "Binary search needs SORTED array. Check middle element first.",
      "If key is smaller, search left half. If bigger, search right half. Repeat.",
      "Write binary search two ways: iterative (while loop) and recursive (function calls itself).",
      "Return index if found, else return -1. Print result of all three searches.",
    ],
    program: `#include <stdio.h>

int linearSearch(int a[], int n, int key) {
    int i;
    for (i = 0; i < n; i++)
        if (a[i] == key) return i;
    return -1;
}
int binaryIterative(int a[], int n, int key) {
    int low = 0, high = n - 1, mid;
    while (low <= high) {
        mid = (low + high) / 2;
        if (a[mid] == key) return mid;
        else if (key < a[mid]) high = mid - 1;   // go left
        else low = mid + 1;                      // go right
    }
    return -1;
}
int binaryRecursive(int a[], int low, int high, int key) {
    if (low > high) return -1;                   // base case: not found
    int mid = (low + high) / 2;
    if (a[mid] == key) return mid;
    if (key < a[mid]) return binaryRecursive(a, low, mid - 1, key);
    return binaryRecursive(a, mid + 1, high, key);
}
void printResult(char name[], int index, int key) {
    if (index == -1) printf("%s: %d not found.\\n", name, key);
    else printf("%s: %d found at index %d (position %d)\\n",
                name, key, index, index + 1);
}
int main() {
    int a[] = {10, 20, 30, 40, 50, 60, 70};
    int n = 7, key, i;
    printf("Sorted array: ");
    for (i = 0; i < n; i++) printf("%d ", a[i]);
    printf("\\nEnter key to search: ");
    scanf("%d", &key);
    printResult("Linear search   ", linearSearch(a, n, key), key);
    printResult("Binary iterative", binaryIterative(a, n, key), key);
    printResult("Binary recursive", binaryRecursive(a, 0, n - 1, key), key);
    return 0;
}`,
    sampleInput: `40`,
    sampleOutput: `Sorted array: 10 20 30 40 50 60 70
Enter key to search: 40
Linear search   : 40 found at index 3 (position 4)
Binary iterative: 40 found at index 3 (position 4)
Binary recursive: 40 found at index 3 (position 4)`,
    explanation: [
      "Linear search works on any array, sorted or not, but time is O(n).",
      "Binary search time is O(log n) because half array is removed in every step. Very fast for big data.",
      "Binary search will give wrong answer if array is not sorted. This is the main condition.",
      "Iterative and recursive binary search do same work. Recursive uses extra stack memory.",
      "Try key 25 also: all three should print not found.",
    ],
  },
  "data-structures:7": {
    language: "C",
    algorithm: [
      "Insertion sort: take one key element, shift bigger elements right, insert key in correct place.",
      "Repeat for every element from index 1 to n-1. Left part is always sorted.",
      "Hash table size 10, empty slot = -1. Hash index = key % 10.",
      "Collision: if slot is full, try next slot (index+1) % 10. This is linear probing.",
      "Display sorted array and hash table with index numbers.",
    ],
    program: `#include <stdio.h>
#define SIZE 10

void insertionSort(int a[], int n) {
    int i, j, key;
    for (i = 1; i < n; i++) {
        key = a[i];                     // take one element
        j = i - 1;
        while (j >= 0 && a[j] > key) {  // shift bigger elements right
            a[j + 1] = a[j];
            j--;
        }
        a[j + 1] = key;                 // insert key in correct place
    }
}
void hashInsert(int table[], int key) {
    int index = key % SIZE;             // hash function
    int start = index;
    while (table[index] != -1) {        // collision: slot already full
        index = (index + 1) % SIZE;     // linear probing: next slot
        if (index == start) { printf("Hash table full!\\n"); return; }
    }
    table[index] = key;
    printf("Key %d stored at index %d\\n", key, index);
}
int main() {
    int a[] = {30, 10, 50, 20, 40};
    int n = 5, i;
    int table[SIZE];
    int keys[] = {25, 35, 45, 12};      // 25,35,45 all give index 5 first
    for (i = 0; i < SIZE; i++) table[i] = -1;

    printf("Before sort: ");
    for (i = 0; i < n; i++) printf("%d ", a[i]);
    insertionSort(a, n);
    printf("\\nAfter insertion sort: ");
    for (i = 0; i < n; i++) printf("%d ", a[i]);
    printf("\\n\\nHash insertion (size 10):\\n");
    for (i = 0; i < 4; i++) hashInsert(table, keys[i]);
    printf("\\nHash table:\\n");
    for (i = 0; i < SIZE; i++)
        printf("Index %d: %d\\n", i, table[i]);
    return 0;
}`,
    sampleInput: `(no input - values are fixed in program)`,
    sampleOutput: `Before sort: 30 10 50 20 40
After insertion sort: 10 20 30 40 50

Hash insertion (size 10):
Key 25 stored at index 5
Key 35 stored at index 6
Key 45 stored at index 7
Key 12 stored at index 2

Hash table:
Index 0: -1
Index 1: -1
Index 2: 12
Index 3: -1
Index 4: -1
Index 5: 25
Index 6: 35
Index 7: 45
Index 8: -1
Index 9: -1`,
    explanation: [
      "Insertion sort is like arranging playing cards in hand, one card at a time. Time O(n^2), good for small data.",
      "Hashing gives very fast search, average O(1), because index is calculated directly from key.",
      "Collision means two keys want same index. 25, 35, 45 all want index 5.",
      "Linear probing solves collision by checking next, next slot till empty slot is found.",
      "-1 means empty slot here, so this program stores only positive keys.",
    ],
  },
  "data-structures:8": {
    language: "C",
    algorithm: [
      "BST rule: left child smaller than root, right child bigger than root.",
      "Insert: compare with root, go left or right, insert at empty place.",
      "Traversals: inorder = Left-Root-Right (sorted), preorder = Root-Left-Right, postorder = Left-Right-Root.",
      "Search: compare key, go left if smaller, right if bigger, till found or NULL.",
      "Delete: leaf remove; one child replace; two children replace with inorder successor.",
    ],
    program: `#include <stdio.h>
#include <stdlib.h>
struct Node { int data; struct Node *left, *right; };

struct Node* newNode(int val) {
    struct Node *p = malloc(sizeof(struct Node));
    p->data = val; p->left = p->right = NULL;
    return p;
}
struct Node* insert(struct Node *root, int val) {
    if (!root) return newNode(val);
    if (val < root->data) root->left = insert(root->left, val);
    else if (val > root->data) root->right = insert(root->right, val);
    return root;
}
void inorder(struct Node *r) {
    if (!r) return;
    inorder(r->left); printf("%d ", r->data); inorder(r->right);
}
void preorder(struct Node *r) {
    if (!r) return;
    printf("%d ", r->data); preorder(r->left); preorder(r->right);
}
void postorder(struct Node *r) {
    if (!r) return;
    postorder(r->left); postorder(r->right); printf("%d ", r->data);
}
int search(struct Node *r, int key) {
    if (!r) return 0;
    if (r->data == key) return 1;
    return key < r->data ? search(r->left, key) : search(r->right, key);
}
struct Node* deleteNode(struct Node *r, int key) {
    if (!r) return NULL;
    if (key < r->data) r->left = deleteNode(r->left, key);
    else if (key > r->data) r->right = deleteNode(r->right, key);
    else {
        if (!r->left) { struct Node *t = r->right; free(r); return t; }
        if (!r->right) { struct Node *t = r->left; free(r); return t; }
        struct Node *s = r->right;                 // inorder successor
        while (s->left) s = s->left;
        r->data = s->data;
        r->right = deleteNode(r->right, s->data);
    }
    return r;
}
int main() {
    struct Node *root = NULL;
    int values[] = {50, 30, 70, 20, 40, 60, 80};
    int i, key;
    for (i = 0; i < 7; i++) root = insert(root, values[i]);
    printf("Inorder   : "); inorder(root);
    printf("\\nPreorder  : "); preorder(root);
    printf("\\nPostorder : "); postorder(root);
    printf("\\nEnter key to search: ");
    scanf("%d", &key);
    printf(search(root, key) ? "%d found in BST.\\n" : "%d not found.\\n", key);
    root = deleteNode(root, 30);
    printf("After deleting 30, inorder: "); inorder(root);
    printf("\\n");
    return 0;
}`,
    sampleInput: `40`,
    sampleOutput: `Inorder   : 20 30 40 50 60 70 80
Preorder  : 50 30 20 40 70 60 80
Postorder : 20 40 30 60 80 70 50
Enter key to search: 40
40 found in BST.
After deleting 30, inorder: 20 40 50 60 70 80`,
    explanation: [
      "Inorder traversal of BST always gives sorted order. This is a favourite viva point.",
      "Search, insert, delete are O(log n) average, but O(n) worst if tree becomes like a line (sorted input).",
      "Delete is hardest case: node with two children is replaced by smallest value in right subtree.",
      "BST is used in databases, file systems and fast searching of ordered data.",
    ],
  },
  "data-structures:9": {
    language: "C",
    algorithm: [
      "Problem: small college library must add books, issue, return, search and display.",
      "Chosen structure: array of struct Book (id, title, issued flag) + linear search.",
      "Add book at end if space. Search by id one by one.",
      "Issue: if book found and not issued, mark issued=1. Return: mark issued=0.",
      "Display all books with Available/Issued status. Repeat menu till exit.",
    ],
    program: `#include <stdio.h>
#include <string.h>
#define MAX 100

// CASE STUDY JUSTIFICATION:
// Problem: small library, max 100 books, need add/search/issue/return.
// Chosen: array of structs. Simple to code, display is easy O(n),
// search O(n) is fine for 100 books. No pointer errors.
// Not linked list: insert/delete benefit not needed here.
// Not hash table: faster search O(1), but extra complexity for small data.
// Future: if books become 100000, shift to hash table / database.

struct Book { int id; char title[50]; int issued; };
struct Book books[MAX];
int count = 0;

int findBook(int id) {                  // linear search, returns index or -1
    int i;
    for (i = 0; i < count; i++)
        if (books[i].id == id) return i;
    return -1;
}
void addBook(int id, char title[]) {
    if (count == MAX) { printf("Library full!\\n"); return; }
    if (findBook(id) != -1) { printf("Book id already exists.\\n"); return; }
    books[count].id = id;
    strcpy(books[count].title, title);
    books[count].issued = 0;
    count++;
    printf("Book added: %d - %s\\n", id, title);
}
void issueBook(int id) {
    int i = findBook(id);
    if (i == -1) printf("Book not found.\\n");
    else if (books[i].issued) printf("Already issued to someone.\\n");
    else { books[i].issued = 1; printf("Issued: %s\\n", books[i].title); }
}
void returnBook(int id) {
    int i = findBook(id);
    if (i == -1) printf("Book not found.\\n");
    else if (!books[i].issued) printf("Book was not issued.\\n");
    else { books[i].issued = 0; printf("Returned: %s\\n", books[i].title); }
}
void display() {
    int i;
    for (i = 0; i < count; i++)
        printf("%d  %-20s  %s\\n", books[i].id, books[i].title,
               books[i].issued ? "Issued" : "Available");
}
int main() {
    addBook(101, "Data Structures");
    addBook(102, "Database Systems");
    addBook(103, "Operating Systems");
    issueBook(102);
    issueBook(102);                     // second time: should refuse
    display();
    returnBook(102);
    printf("After return:\\n");
    display();
    return 0;
}`,
    sampleInput: `(no input - demo data is fixed in program)`,
    sampleOutput: `Book added: 101 - Data Structures
Book added: 102 - Database Systems
Book added: 103 - Operating Systems
Issued: Database Systems
Already issued to someone.
101  Data Structures       Available
102  Database Systems      Issued
103  Operating Systems     Available
Returned: Database Systems
After return:
101  Data Structures       Available
102  Database Systems      Available
103  Operating Systems     Available`,
    explanation: [
      "Case study marks come from justification, not only code: problem, choice, why, complexity, limitation.",
      "Array of structs keeps one book data together: id, title and issued status in one place.",
      "Add/display: O(n) display, O(1) add at end. Search/issue/return: O(n) linear search.",
      "Limitation: fixed size 100 and slow search for huge library. Solution later: hash table or DBMS.",
      "Same thinking for other problems: undo = stack, ticket line = queue, fast search = hash/BST.",
    ],
  },
  "dbms:1": {
    language: "MongoDB (mongosh)",
    algorithm: [
      "Create/use database college. Collection students is created automatically.",
      "CREATE: insertOne one student, insertMany more students.",
      "READ: find all, find with condition marks >= 80, sort by marks.",
      "UPDATE: updateOne with $set to change marks; $inc to add bonus marks.",
      "DELETE: deleteOne one student. Count documents to verify.",
    ],
    program: `// Lab 1: MongoDB CRUD on students collection
// Run in mongosh. CRUD = Create, Read, Update, Delete.

use college

// CREATE: insert one student
db.students.insertOne({
  roll: 1, name: "Asha", course: "CSE", marks: 88, city: "Bangalore"
})

// CREATE: insert many students at once
db.students.insertMany([
  { roll: 2, name: "Ravi",  course: "CSE", marks: 72, city: "Mysore" },
  { roll: 3, name: "Meena", course: "ECE", marks: 91, city: "Bangalore" },
  { roll: 4, name: "Kiran", course: "CSE", marks: 65, city: "Hubli" }
])

// READ: show all students
db.students.find()

// READ: only CSE students with marks >= 70, highest marks first
db.students.find({ course: "CSE", marks: { $gte: 70 } })
           .sort({ marks: -1 })

// READ: one student only, show name and marks (hide _id)
db.students.findOne({ roll: 1 }, { _id: 0, name: 1, marks: 1 })

// UPDATE: change Ravi marks from 72 to 78
db.students.updateOne({ roll: 2 }, { $set: { marks: 78 } })

// UPDATE: give 2 bonus marks to all Bangalore students
db.students.updateMany({ city: "Bangalore" }, { $inc: { marks: 2 } })

// DELETE: remove student roll 4
db.students.deleteOne({ roll: 4 })

// Verify final data
db.students.countDocuments()
db.students.find().sort({ roll: 1 })`,
    sampleInput: `Run each command in mongosh, one by one.`,
    sampleOutput: `switched to db college
{ acknowledged: true, insertedId: ObjectId('...') }
{ acknowledged: true, insertedIds: { '0': ObjectId('...'), ... } }
// find CSE, marks >= 70:
{ roll: 1, name: 'Asha', course: 'CSE', marks: 88, city: 'Bangalore' }
{ roll: 2, name: 'Ravi', course: 'CSE', marks: 72, city: 'Mysore' }
{ name: 'Asha', marks: 88 }
{ acknowledged: true, matchedCount: 1, modifiedCount: 1 }
{ acknowledged: true, matchedCount: 2, modifiedCount: 2 }
{ acknowledged: true, deletedCount: 1 }
3
// final: Asha 90, Ravi 78, Meena 93 (bonus applied)`,
    explanation: [
      "MongoDB stores documents (like JSON objects), not rows. Each student can have flexible fields.",
      "find({course: 'CSE'}) means filter. $gte means greater than or equal. sort({marks:-1}) means descending.",
      "updateOne needs filter + $set. Without $set, whole document may be replaced - be careful.",
      "Always check matchedCount/modifiedCount/deletedCount to confirm command worked.",
    ],
  },
  "dbms:2": {
    language: "MongoDB (mongosh)",
    algorithm: [
      "Create customers and orders collections with sample data.",
      "Aggregation pipeline: $match filters, $group groups, $sort sorts, $project shapes output.",
      "Find total order amount and order count for each customer.",
      "Complex query: $lookup joins orders with customers (like SQL JOIN).",
      "Create index on customer_id and check with getIndexes / explain.",
    ],
    program: `// Lab 2: Aggregation, complex queries and indexing
use shop

db.customers.insertMany([
  { _id: 1, name: "Asha", city: "Bangalore" },
  { _id: 2, name: "Ravi", city: "Mysore" }
])
db.orders.insertMany([
  { _id: 101, customer_id: 1, item: "Laptop", amount: 55000, status: "paid" },
  { _id: 102, customer_id: 1, item: "Mouse",  amount: 800,   status: "paid" },
  { _id: 103, customer_id: 2, item: "Phone",  amount: 18000, status: "paid" },
  { _id: 104, customer_id: 2, item: "Cover",  amount: 500,   status: "pending" }
])

// Aggregation: total paid amount per customer, biggest first
db.orders.aggregate([
  { $match: { status: "paid" } },
  { $group: {
      _id: "$customer_id",
      totalAmount: { $sum: "$amount" },
      orderCount: { $sum: 1 },
      avgAmount: { $avg: "$amount" }
  } },
  { $sort: { totalAmount: -1 } }
])

// Complex query: orders above 1000, show item and amount only
db.orders.find(
  { amount: { $gt: 1000 }, status: "paid" },
  { _id: 0, item: 1, amount: 1, customer_id: 1 }
).sort({ amount: -1 }).limit(5)

// $lookup: join orders with customer name (like SQL JOIN)
db.orders.aggregate([
  { $lookup: {
      from: "customers",
      localField: "customer_id",
      foreignField: "_id",
      as: "customer"
  } },
  { $project: { _id: 0, item: 1, amount: 1,
                customerName: { $arrayElemAt: ["$customer.name", 0] } } }
])

// Index: makes search by customer_id fast
db.orders.createIndex({ customer_id: 1 })
db.orders.createIndex({ status: 1, amount: -1 })   // compound index
db.orders.getIndexes()
db.orders.find({ customer_id: 1 }).explain("executionStats")`,
    sampleInput: `Run each command in mongosh, one by one.`,
    sampleOutput: `// Aggregation result:
{ _id: 1, totalAmount: 55800, orderCount: 2, avgAmount: 27900 }
{ _id: 2, totalAmount: 18000, orderCount: 1, avgAmount: 18000 }
// Orders above 1000:
{ item: 'Laptop', amount: 55000, customer_id: 1 }
{ item: 'Phone', amount: 18000, customer_id: 2 }
// $lookup result (first rows):
{ item: 'Laptop', amount: 55000, customerName: 'Asha' }
{ item: 'Mouse', amount: 800, customerName: 'Asha' }
{ item: 'Phone', amount: 18000, customerName: 'Ravi' }
// createIndex returns index name, example:
customer_id_1
status_1_amount_-1`,
    explanation: [
      "Aggregation pipeline works stage by stage: output of one stage goes to next stage.",
      "$group _id is the grouping key. $sum adds values, $sum:1 counts documents, $avg finds average.",
      "Pending order 500 is removed by $match, so Ravi total is 18000, not 18500.",
      "Index is like book index page: MongoDB finds documents fast without scanning all. Extra index uses disk and slows inserts a little.",
    ],
  },
  "dbms:3": {
    language: "SQL (MySQL)",
    algorithm: [
      "DDL = Data Definition Language: commands that create/change structure.",
      "CREATE DATABASE and USE it. CREATE TABLE with columns and data types.",
      "Add rules: PRIMARY KEY, NOT NULL, UNIQUE, CHECK, FOREIGN KEY.",
      "ALTER TABLE to add a column. DESCRIBE to see structure.",
      "DROP a test table. TRUNCATE removes all rows but keeps table (know difference).",
    ],
    program: `-- Lab 3: SQL DDL commands (MySQL)
CREATE DATABASE IF NOT EXISTS college;
USE college;

-- Parent table first (students will refer to courses)
CREATE TABLE courses (
    course_id INT PRIMARY KEY,
    title VARCHAR(50) NOT NULL,
    credits INT CHECK (credits > 0)
);

CREATE TABLE students (
    roll INT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    email VARCHAR(80) UNIQUE,
    marks INT CHECK (marks BETWEEN 0 AND 100),
    course_id INT,
    FOREIGN KEY (course_id) REFERENCES courses(course_id)
);

-- Add new column after table creation
ALTER TABLE students ADD COLUMN city VARCHAR(30) DEFAULT 'Bangalore';

-- Change column size
ALTER TABLE students MODIFY COLUMN name VARCHAR(80);

-- Rename a column (MySQL 8)
ALTER TABLE students RENAME COLUMN city TO home_city;

-- See table structure
DESCRIBE students;
SHOW TABLES;

-- Test table: create then drop
CREATE TABLE test_table (id INT);
DROP TABLE test_table;

-- TRUNCATE removes all rows, table remains (do not run on real data)
-- TRUNCATE TABLE students;

-- DROP DATABASE college;  -- danger: deletes full database`,
    sampleInput: `Run script in MySQL. No user input.`,
    sampleOutput: `Query OK, 1 row affected (database created)
Database changed
Query OK, 0 rows affected (courses created)
Query OK, 0 rows affected (students created)
Query OK, 0 rows affected (column added)
-- DESCRIBE students shows:
roll      int          NO   PRI
name      varchar(80)  NO
email     varchar(80)  YES  UNI
marks     int          YES
course_id int          YES  MUL
home_city varchar(30)  YES  Bangalore
-- SHOW TABLES: courses, students`,
    explanation: [
      "DDL changes structure, not data. Main commands: CREATE, ALTER, DROP, TRUNCATE.",
      "PRIMARY KEY = unique + not null, identifies each row. FOREIGN KEY links two tables and protects relation.",
      "CHECK and UNIQUE stop wrong data at database level, example marks 150 will be rejected.",
      "DROP removes table fully. TRUNCATE removes rows only. Both are dangerous, take backup first.",
    ],
  },
  "dbms:4": {
    language: "SQL (MySQL)",
    algorithm: [
      "DML = Data Manipulation Language: commands that work on data rows.",
      "INSERT rows into courses and students (parent table first).",
      "SELECT with WHERE, ORDER BY and LIMIT to read needed rows.",
      "UPDATE marks with WHERE. DELETE one row with WHERE.",
      "Use transaction: START TRANSACTION, check, then COMMIT or ROLLBACK.",
    ],
    program: `-- Lab 4: SQL DML commands (MySQL)
USE college;

INSERT INTO courses VALUES
  (1, 'Data Structures', 4),
  (2, 'DBMS', 4);

INSERT INTO students (roll, name, email, marks, course_id, home_city) VALUES
  (1, 'Asha',  'asha@mail.com',  88, 1, 'Bangalore'),
  (2, 'Ravi',  'ravi@mail.com',  72, 1, 'Mysore'),
  (3, 'Meena', 'meena@mail.com', 91, 2, 'Bangalore'),
  (4, 'Kiran', 'kiran@mail.com', 65, 2, 'Hubli');

-- Read all students, highest marks first
SELECT roll, name, marks FROM students ORDER BY marks DESC;

-- Read only Bangalore students with marks above 80
SELECT name, marks FROM students
WHERE home_city = 'Bangalore' AND marks > 80;

-- Update one student (WHERE is compulsory for safety)
UPDATE students SET marks = 78 WHERE roll = 2;

-- Give 2 bonus marks to course 1 students
UPDATE students SET marks = marks + 2 WHERE course_id = 1;

-- Delete one student
DELETE FROM students WHERE roll = 4;

-- Transaction example: both updates happen together or not at all
START TRANSACTION;
UPDATE students SET marks = marks + 1 WHERE roll = 1;
UPDATE students SET marks = marks + 1 WHERE roll = 3;
COMMIT;
-- ROLLBACK;  -- use instead of COMMIT to cancel transaction

SELECT * FROM students ORDER BY roll;`,
    sampleInput: `Run after Lab 3 tables are created.`,
    sampleOutput: `Query OK, 2 rows affected
Query OK, 4 rows affected
-- ORDER BY marks DESC:
3  Meena  91
1  Asha   88
2  Ravi   72
4  Kiran  65
-- Bangalore and marks > 80:
Asha 88
Meena 91
-- Final SELECT:
1  Asha   asha@mail.com   91  1  Bangalore
2  Ravi   ravi@mail.com   80  1  Mysore
3  Meena  meena@mail.com  92  2  Bangalore`,
    explanation: [
      "DML commands: INSERT, SELECT, UPDATE, DELETE. SELECT only reads, others change data.",
      "Never run UPDATE/DELETE without WHERE in real work - it will change/delete all rows.",
      "Final marks check: Asha 88+2+1=91, Ravi 78+2=80, Meena 91+1=92. Kiran deleted.",
      "Transaction keeps data safe: COMMIT saves, ROLLBACK cancels if something goes wrong.",
    ],
  },
  "dbms:5": {
    language: "SQL (MySQL)",
    algorithm: [
      "Aggregate functions work on many rows: COUNT, SUM, AVG, MAX, MIN.",
      "String functions work on text: UPPER, LOWER, LENGTH, CONCAT.",
      "Numeric functions: ROUND, ABS, MOD. Date functions: CURDATE, NOW, DATEDIFF.",
      "Conditional function CASE gives grade based on marks.",
      "Run each SELECT and note result in lab record.",
    ],
    program: `-- Lab 5: SQL functions (MySQL)
USE college;

-- Aggregate functions: one result from many rows
SELECT COUNT(*) AS total_students,
       SUM(marks) AS total_marks,
       AVG(marks) AS average_marks,
       MAX(marks) AS highest,
       MIN(marks) AS lowest
FROM students;

-- String functions
SELECT name,
       UPPER(name) AS upper_name,
       LOWER(email) AS lower_email,
       LENGTH(name) AS name_length,
       CONCAT(name, ' - ', home_city) AS name_city
FROM students;

-- Numeric functions
SELECT ROUND(AVG(marks), 2) AS avg_rounded,
       ABS(-50) AS absolute_value,
       MOD(17, 5) AS remainder
FROM students;

-- Date functions
SELECT CURDATE() AS today,
       NOW() AS current_time,
       YEAR(CURDATE()) AS current_year,
       DATEDIFF(CURDATE(), '2026-01-01') AS days_from_jan1;

-- CASE function: grade from marks
SELECT name, marks,
       CASE
         WHEN marks >= 90 THEN 'A'
         WHEN marks >= 75 THEN 'B'
         WHEN marks >= 60 THEN 'C'
         ELSE 'Needs improvement'
       END AS grade
FROM students
ORDER BY marks DESC;

-- IFNULL: show text when value is NULL
SELECT name, IFNULL(home_city, 'Not given') AS city FROM students;`,
    sampleInput: `Run after Lab 4 data (Asha 91, Ravi 80, Meena 92). Date output changes daily.`,
    sampleOutput: `-- Aggregate:
total_students 3, total_marks 263, average_marks 87.6667,
highest 92, lowest 80
-- String (first row):
Asha  ASHA  asha@mail.com  4  Asha - Bangalore
-- Numeric:
avg_rounded 87.67, absolute_value 50, remainder 2
-- Date (example):
today 2026-12-24, current_year 2026
-- Grade:
Meena 92 A
Asha  91 A
Ravi  80 B`,
    explanation: [
      "Aggregate functions ignore NULL values except COUNT(*), which counts all rows.",
      "AVG gives decimal answer. ROUND(...,2) keeps only 2 decimal places for neat output.",
      "CASE is like if-else in SQL. Conditions are checked top to bottom, first true wins.",
      "Date functions help in real reports: age, days left, monthly sales, expiry check.",
    ],
  },
  "dbms:6": {
    language: "SQL (MySQL)",
    algorithm: [
      "Comparison operators: =, >, <, >=, <=, <> (not equal).",
      "Logical operators: AND (both true), OR (any true), NOT (opposite).",
      "Special operators: BETWEEN range, IN list, LIKE pattern, IS NULL.",
      "Set operations combine two SELECT results: UNION removes duplicates, UNION ALL keeps all.",
      "Both SELECTs in UNION must have same number of columns.",
    ],
    program: `-- Lab 6: SQL operators and set operations (MySQL)
USE college;

-- Comparison + logical operators
SELECT name, marks FROM students
WHERE marks >= 80 AND home_city = 'Bangalore';

SELECT name, marks FROM students
WHERE marks < 85 OR home_city = 'Mysore';

-- BETWEEN: range including both ends
SELECT name, marks FROM students
WHERE marks BETWEEN 80 AND 91;

-- IN: value matches any one in list
SELECT name, home_city FROM students
WHERE home_city IN ('Bangalore', 'Hubli');

-- LIKE: pattern matching. % = many characters, _ = one character
SELECT name, email FROM students
WHERE email LIKE '%@mail.com';

SELECT name FROM students WHERE name LIKE 'A%';

-- IS NULL and IS NOT NULL (never write = NULL)
SELECT name FROM students WHERE home_city IS NULL;
SELECT name FROM students WHERE email IS NOT NULL;

-- Arithmetic operator in SELECT
SELECT name, marks, marks + 5 AS marks_after_bonus FROM students;

-- UNION: names of course 1 and course 2 students, duplicates removed
SELECT name FROM students WHERE course_id = 1
UNION
SELECT name FROM students WHERE course_id = 2;

-- UNION ALL: keeps duplicates, use when counting both groups
SELECT course_id FROM students WHERE marks >= 90
UNION ALL
SELECT course_id FROM students WHERE home_city = 'Bangalore';

-- INTERSECT / EXCEPT need MySQL 8.0.31+ (try if available):
-- SELECT name FROM students WHERE marks >= 80
-- INTERSECT SELECT name FROM students WHERE home_city = 'Bangalore';`,
    sampleInput: `Run after Lab 4 data (Asha 91 Bangalore, Ravi 80 Mysore, Meena 92 Bangalore).`,
    sampleOutput: `-- marks>=80 AND Bangalore: Asha 91, Meena 92
-- marks<85 OR Mysore: Ravi 80
-- BETWEEN 80 AND 91: Asha 91, Ravi 80
-- IN Bangalore/Hubli: Asha, Meena
-- email LIKE %@mail.com: Asha, Ravi, Meena
-- name LIKE A%: Asha
-- home_city IS NULL: empty set (no rows)
-- UNION course names: Asha, Ravi, Meena
-- UNION ALL course_id: 1, 2, 1, 2 (duplicates kept)`,
    explanation: [
      "AND makes condition strict, OR makes condition wide. Use brackets when mixing both.",
      "BETWEEN 80 AND 91 includes 80 and 91 also. LIKE 'A%' means name starting with A.",
      "NULL means unknown/missing, so check with IS NULL, never = NULL.",
      "UNION removes duplicate rows and is slower. UNION ALL keeps duplicates and is faster.",
    ],
  },
  "dbms:7": {
    language: "SQL (MySQL)",
    algorithm: [
      "JOIN combines rows from two tables using matching column, here course_id.",
      "INNER JOIN: only matching rows from both tables.",
      "LEFT JOIN: all left table rows, NULL where right side has no match.",
      "RIGHT JOIN: all right table rows. NATURAL JOIN matches same-name columns automatically.",
      "Add one student without course and one course without students to see NULL clearly.",
    ],
    program: `-- Lab 7: SQL joins (MySQL)
USE college;

-- Extra data to see outer join NULL values clearly
INSERT INTO courses VALUES (3, 'Operating Systems', 3);
INSERT INTO students (roll, name, email, marks, course_id, home_city)
VALUES (5, 'Divya', 'divya@mail.com', 84, NULL, 'Bangalore');

-- INNER JOIN: student + course title, only matched rows
SELECT s.roll, s.name, s.marks, c.title AS course
FROM students s
INNER JOIN courses c ON s.course_id = c.course_id
ORDER BY s.roll;

-- LEFT OUTER JOIN: all students, Divya gets NULL course
SELECT s.name, c.title AS course
FROM students s
LEFT JOIN courses c ON s.course_id = c.course_id
ORDER BY s.roll;

-- RIGHT OUTER JOIN: all courses, Operating Systems gets NULL student
SELECT s.name, c.title AS course
FROM students s
RIGHT JOIN courses c ON s.course_id = c.course_id
ORDER BY c.course_id;

-- NATURAL JOIN: auto-match same column name course_id (use carefully)
SELECT name, title FROM students NATURAL JOIN courses;

-- Self join idea: pairs of students from same city
SELECT a.name AS student1, b.name AS student2, a.home_city
FROM students a
JOIN students b
  ON a.home_city = b.home_city AND a.roll < b.roll;

-- Cross join: every student x every course (small tables only)
SELECT COUNT(*) AS cross_rows FROM students CROSS JOIN courses;`,
    sampleInput: `Run after Labs 3-4. Students: Asha/Ravi course 1, Meena course 2, Divya no course.`,
    sampleOutput: `-- INNER JOIN:
1 Asha 91 Data Structures
2 Ravi 80 Data Structures
3 Meena 92 DBMS
-- LEFT JOIN adds:
Divya NULL
-- RIGHT JOIN adds:
NULL Operating Systems
-- NATURAL JOIN: Asha/Data Structures, Ravi/Data Structures, Meena/DBMS
-- Same-city pairs: Asha-Meena, Asha-Divya, Meena-Divya (Bangalore)
-- cross_rows: 12  (4 students x 3 courses)`,
    explanation: [
      "JOIN ON condition tells how tables connect. Without ON, you get cross join - usually wrong.",
      "INNER JOIN drops unmatched rows. LEFT/RIGHT JOIN keeps all rows of one side with NULL filling.",
      "NATURAL JOIN is short but risky: if another same-name column is added later, result changes silently.",
      "Aliases s and c make query short and clear which table each column belongs to.",
    ],
  },
  "dbms:8": {
    language: "SQL (MySQL)",
    algorithm: [
      "GROUP BY makes groups, example one group per course_id.",
      "Aggregate per group: COUNT students, AVG marks per course.",
      "HAVING filters groups after grouping. WHERE filters rows before grouping.",
      "ORDER BY sorts final result. LIMIT shows top few rows.",
      "CREATE INDEX on marks/course_id for fast search, check with SHOW INDEX and EXPLAIN.",
    ],
    program: `-- Lab 8: GROUP BY, HAVING, ORDER BY and indexing (MySQL)
USE college;

-- Students and average marks per course
SELECT course_id,
       COUNT(*) AS student_count,
       AVG(marks) AS avg_marks,
       MAX(marks) AS top_marks
FROM students
WHERE course_id IS NOT NULL
GROUP BY course_id
ORDER BY avg_marks DESC;

-- HAVING: only courses whose average is above 85
SELECT course_id, AVG(marks) AS avg_marks
FROM students
WHERE course_id IS NOT NULL
GROUP BY course_id
HAVING AVG(marks) > 85
ORDER BY avg_marks DESC;

-- Group by city, biggest group first
SELECT home_city, COUNT(*) AS students_in_city
FROM students
GROUP BY home_city
ORDER BY students_in_city DESC, home_city;

-- Top 2 students overall
SELECT name, marks FROM students
ORDER BY marks DESC
LIMIT 2;

-- Index for fast search/sort on marks and course
CREATE INDEX idx_students_marks ON students(marks);
CREATE INDEX idx_students_course_marks ON students(course_id, marks);

SHOW INDEX FROM students;

-- EXPLAIN shows whether index is used
EXPLAIN SELECT name, marks FROM students WHERE marks > 85;
EXPLAIN SELECT name FROM students WHERE course_id = 1 ORDER BY marks DESC;

-- Remove index if not needed:
-- DROP INDEX idx_students_marks ON students;`,
    sampleInput: `Run after Lab 7 data (course1: Asha 91, Ravi 80; course2: Meena 92; Divya no course).`,
    sampleOutput: `-- Per course, avg descending:
2  1  92.0000  92
1  2  85.5000  91
-- HAVING avg > 85:
2  92.0000
1  85.5000
-- By city:
Bangalore 3
Mysore 1
-- Top 2: Meena 92, Asha 91
-- SHOW INDEX lists PRIMARY, email, idx_students_marks,
-- idx_students_course_marks. EXPLAIN key column shows index name.`,
    explanation: [
      "WHERE runs before GROUP BY (row filter), HAVING runs after GROUP BY (group filter).",
      "Every non-aggregate column in SELECT should normally appear in GROUP BY.",
      "Index speeds SELECT/WHERE/ORDER BY but takes space and slows INSERT/UPDATE a little.",
      "Do not index every column. Index columns used often in WHERE, JOIN and ORDER BY.",
    ],
  },
  "dbms:9": {
    language: "Shell + SQL (MySQL)",
    algorithm: [
      "Backup means safe copy of database. Take backup before big changes.",
      "mysqldump exports database college to backup.sql file.",
      "Verify backup file exists and has size. Keep copy in another place also.",
      "Recovery/restore: create empty database and load backup.sql into it.",
      "Test restore on test database first, count rows, then use for real recovery.",
    ],
    program: `# Lab 9: Backup and recovery (MySQL)
# Run in terminal (Linux/macOS). -p asks password safely, do not write
# password inside script.

# 1) Full backup of college database
mysqldump -u root -p --databases college > college_backup.sql

# 2) Backup with date in file name (good practice)
mysqldump -u root -p college > college_$(date +%F).sql

# 3) Backup only one table (students)
mysqldump -u root -p college students > students_backup.sql

# 4) Check backup file: size and first lines
ls -lh college_backup.sql
head -n 20 college_backup.sql

# 5) Restore into a TEST database first (safe recovery practice)
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS college_test;"
mysql -u root -p college_test < college_backup.sql

# 6) Verify restored data
mysql -u root -p -e "USE college_test; SHOW TABLES; SELECT COUNT(*) FROM students;"

# 7) Real recovery: restore into college (only after checking test)
# mysql -u root -p college < college_backup.sql

# 8) Point-in-time recovery idea (advanced):
# Full backup + binary logs replay changes after backup time.
# mysqlbinlog binlog.000001 | mysql -u root -p

# PostgreSQL equivalents (for viva comparison):
# pg_dump college > college_backup.sql
# psql college_test < college_backup.sql`,
    sampleInput: `Run in terminal. Enter MySQL password when asked.`,
    sampleOutput: `# mysqldump asks: Enter password: ****
# (no success message means backup file was created)
$ ls -lh college_backup.sql
-rw-r--r-- 1 user user 4.2K college_backup.sql
$ head -n 20 college_backup.sql
-- MySQL dump 10.13
-- Host: localhost    Database: college
CREATE TABLE courses (...);
INSERT INTO courses VALUES (1,'Data Structures',4),...;
# Verify restore:
Tables_in_college_test: courses, students
COUNT(*) FROM students: 4`,
    explanation: [
      "Backup is useless if restore is never tested. Always test restore in college_test first.",
      "mysqldump file is plain SQL text: CREATE TABLE + INSERT commands. Restore simply runs them again.",
      "Keep backups with date in name and copy to external drive/cloud. One copy on same disk is not safe.",
      "Recovery types: full restore from backup, and point-in-time recovery using binary logs to reach exact time before mistake.",
    ],
  },
  "dbms:10": {
    language: "SQL (MySQL)",
    algorithm: [
      "Admin creates users with CREATE USER and strong password.",
      "GRANT gives only needed permission: SELECT for viewer, INSERT/UPDATE for staff.",
      "SHOW GRANTS checks permissions. Test login as new user.",
      "REVOKE removes permission. DROP USER removes user fully.",
      "Principle: least privilege - give minimum access needed for work.",
    ],
    program: `-- Lab 10: Users and database administration (MySQL)
-- Run as root/admin user.

-- 1) Create users (change passwords before real use)
CREATE USER 'viewer'@'localhost' IDENTIFIED BY 'Viewer@123';
CREATE USER 'staff'@'localhost' IDENTIFIED BY 'Staff@123';

-- 2) Viewer can only read students table
GRANT SELECT ON college.students TO 'viewer'@'localhost';

-- 3) Staff can read, add and update students, but cannot delete
GRANT SELECT, INSERT, UPDATE ON college.students TO 'staff'@'localhost';

-- 4) Staff can read courses also
GRANT SELECT ON college.courses TO 'staff'@'localhost';

-- 5) Check permissions
SHOW GRANTS FOR 'viewer'@'localhost';
SHOW GRANTS FOR 'staff'@'localhost';

-- 6) Apply changes (needed in some setups)
FLUSH PRIVILEGES;

-- Test in another terminal:
-- mysql -u viewer -p  -> SELECT works, INSERT/DELETE gives error
-- mysql -u staff -p   -> INSERT/UPDATE works, DELETE gives error

-- 7) Remove UPDATE permission from staff
REVOKE UPDATE ON college.students FROM 'staff'@'localhost';
SHOW GRANTS FOR 'staff'@'localhost';

-- 8) Change a user password
ALTER USER 'viewer'@'localhost' IDENTIFIED BY 'NewViewer@456';

-- 9) Remove user fully when not needed (example only)
-- DROP USER 'viewer'@'localhost';

-- See all users (admin only)
SELECT user, host FROM mysql.user;`,
    sampleInput: `Run as MySQL root/admin. Then test login as viewer and staff.`,
    sampleOutput: `Query OK, 0 rows affected (users created)
Query OK, 0 rows affected (grants given)
-- SHOW GRANTS FOR viewer:
GRANT USAGE ON *.* TO 'viewer'@'localhost'
GRANT SELECT ON 'college'.'students' TO 'viewer'@'localhost'
-- As viewer, DELETE attempt:
ERROR 1142 (42000): DELETE command denied to user 'viewer'@'localhost'
-- After REVOKE, staff grants no longer show UPDATE.`,
    explanation: [
      "Never give GRANT ALL to normal users. Viewer needs only SELECT, so give only SELECT.",
      "Permission is per database/table: college.students means only that one table.",
      "REVOKE removes permission but keeps user. DROP USER removes user completely.",
      "Admin duties: users, permissions, backup, monitoring slow queries, and security updates.",
    ],
  },
  "dbms:11": {
    language: "SQL (MySQL) + AI tool notes",
    algorithm: [
      "Choose one AI tool, example Chat2DB / AI2SQL / Copilot / ChatGPT.",
      "Write clear prompt with table name, columns and exact need.",
      "Copy generated SQL, but do not run blindly. Check table/column names.",
      "Check WHERE, JOIN condition and GROUP BY logic against your schema.",
      "Run corrected SQL, compare result with manual expected answer, note learning.",
    ],
    program: `-- Lab 11: AI tools for DBMS - worked example
-- Tool used: Chat2DB (any AI SQL tool is acceptable for lab)
--
-- My schema given to AI:
-- students(roll, name, email, marks, course_id, home_city)
-- courses(course_id, title, credits)
--
-- PROMPT I GAVE:
-- "Write MySQL query: show course title, number of students and
--  average marks per course. Only courses with average above 85.
--  Sort by average marks descending."
--
-- SQL GENERATED BY AI (first version):
-- SELECT c.title, COUNT(s.roll) AS student_count, AVG(s.marks) AS avg_marks
-- FROM courses c JOIN students s ON c.course_id = s.course_id
-- GROUP BY c.title HAVING AVG(s.marks) > 85
-- ORDER BY avg_marks DESC;
--
-- MY VERIFICATION CHECKLIST:
-- 1. Table names correct? courses, students - YES
-- 2. Column names correct? title, roll, marks, course_id - YES
-- 3. JOIN condition correct? c.course_id = s.course_id - YES
-- 4. GROUP BY + HAVING correct? HAVING filters average - YES
-- 5. Any dangerous command? No DELETE/DROP/UPDATE - SAFE to run
-- 6. Small correction: also show course_id for clear record.
--
-- FINAL VERIFIED SQL (run this):
USE college;

SELECT c.course_id,
       c.title,
       COUNT(s.roll) AS student_count,
       ROUND(AVG(s.marks), 2) AS avg_marks
FROM courses c
JOIN students s ON c.course_id = s.course_id
GROUP BY c.course_id, c.title
HAVING AVG(s.marks) > 85
ORDER BY avg_marks DESC;

-- Manual check before running:
-- Data Structures: Asha 91, Ravi 80 -> avg 85.50, count 2
-- DBMS: Meena 92 -> avg 92.00, count 1
-- Operating Systems: no students -> inner join removes it
-- Expected order: DBMS first, Data Structures second.`,
    sampleInput: `Prompt and schema above given to AI tool; final SQL run in MySQL.`,
    sampleOutput: `course_id  title            student_count  avg_marks
2          DBMS             1              92.00
1          Data Structures  2              85.50
-- Result matches manual check. AI SQL was correct after
-- adding course_id and ROUND for neat output.`,
    explanation: [
      "AI tool writes SQL fast, but AI does not know your exact schema unless you give it in prompt.",
      "Good prompt = table names + columns + condition + sorting + database name (MySQL).",
      "Student is responsible for final answer. Verify names, JOIN, WHERE/HAVING and expected result manually.",
      "Never paste real passwords or private student data into public AI tools. Use sample data only.",
      "In viva, explain generated SQL line by line in your own simple words - tool use must be declared.",
    ],
  },
};
