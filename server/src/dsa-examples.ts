// DSA example code + algorithm for every Data Structures concept.
// Keyed by exact concept term from content-parts/subjects-a.json.
// Every snippet is a complete, runnable C program; outputs were verified
// by compiling and running each one with gcc.
export interface DsaExample { algorithm: string[]; code: string; output: string }

export const DSA_EXAMPLES: Record<string, DsaExample> = {
  // ---- Module 1: Introduction and Arrays ----
  "ADT": {
    algorithm: [
      "Decide the operations only: push (add on top) and pop (remove from top).",
      "Hide the inside data (array + top) inside a struct.",
      "User calls push/pop; user does not touch the array directly.",
    ],
    code: `#include <stdio.h>
typedef struct { int a[10]; int top; } Stack; // ADT: data hidden inside
void push(Stack *s, int x) { s->a[++s->top] = x; }
int pop(Stack *s) { return s->a[s->top--]; }
int main() {
    Stack s; s.top = -1;
    push(&s, 10); push(&s, 20);
    printf("Popped: %d\\n", pop(&s));
    return 0;
}`,
    output: "Popped: 20",
  },
  "Array": {
    algorithm: [
      "Create an array with fixed size, for example int a[5].",
      "Store values using index: a[0], a[1], a[2] and so on.",
      "Read any value directly using its index (very fast, O(1)).",
    ],
    code: `#include <stdio.h>
int main() {
    int a[5] = {10, 20, 30, 40, 50};
    printf("a[0] = %d\\n", a[0]);
    printf("a[2] = %d\\n", a[2]);
    a[2] = 99; // update by index
    printf("After update a[2] = %d\\n", a[2]);
    return 0;
}`,
    output: "a[0] = 10\na[2] = 30\nAfter update a[2] = 99",
  },
  "Stack memory": {
    algorithm: [
      "Declare a normal local variable inside a function.",
      "It is created automatically when the function starts.",
      "It is removed automatically when the function ends. No free() needed.",
    ],
    code: `#include <stdio.h>
void demo() {
    int x = 42; // local variable: stack memory
    printf("Inside function x = %d\\n", x);
} // x is removed here automatically
int main() {
    demo();
    printf("Back in main\\n");
    return 0;
}`,
    output: "Inside function x = 42\nBack in main",
  },
  "Heap memory": {
    algorithm: [
      "Ask for memory at run time using malloc().",
      "Check the pointer is not NULL, then use the memory.",
      "Free the memory with free() when work is over.",
    ],
    code: `#include <stdio.h>
#include <stdlib.h>
int main() {
    int *p = malloc(3 * sizeof(int)); // heap memory
    if (p == NULL) return 1;
    p[0] = 5; p[1] = 10; p[2] = 15;
    printf("%d %d %d\\n", p[0], p[1], p[2]);
    free(p); // give memory back
    return 0;
}`,
    output: "5 10 15",
  },
  "Time complexity": {
    algorithm: [
      "Count how many steps grow when input size n grows.",
      "One direct access = O(1). One loop over n items = O(n).",
      "Nested loop over n x n items = O(n^2), much slower for big n.",
    ],
    code: `#include <stdio.h>
int main() {
    int a[5] = {10, 20, 30, 40, 50};
    printf("O(1) access a[3] = %d\\n", a[3]); // 1 step
    int sum = 0;
    for (int i = 0; i < 5; i++) sum += a[i]; // n steps: O(n)
    printf("O(n) sum = %d\\n", sum);
    return 0;
}`,
    output: "O(1) access a[3] = 40\nO(n) sum = 150",
  },

  // ---- Module 2: Linked Lists ----
  "Node": {
    algorithm: [
      "Define a struct Node with two parts: data and next pointer.",
      "Create one node and store a value in data.",
      "Set next = NULL because no next node is linked yet.",
    ],
    code: `#include <stdio.h>
struct Node { int data; struct Node *next; };
int main() {
    struct Node n1;
    n1.data = 10;
    n1.next = NULL; // no next node
    printf("Node data = %d\\n", n1.data);
    printf("Next is NULL\\n");
    return 0;
}`,
    output: "Node data = 10\nNext is NULL",
  },
  "Singly linked list": {
    algorithm: [
      "Create nodes and link them one by one using next pointers.",
      "Start from head and follow next until NULL.",
      "Print data of every node while walking.",
    ],
    code: `#include <stdio.h>
struct Node { int data; struct Node *next; };
int main() {
    struct Node a = {10, NULL}, b = {20, NULL}, c = {30, NULL};
    a.next = &b; b.next = &c; // link 10 -> 20 -> 30
    struct Node *temp = &a;
    while (temp != NULL) {
        printf("%d -> ", temp->data);
        temp = temp->next;
    }
    printf("NULL\\n");
    return 0;
}`,
    output: "10 -> 20 -> 30 -> NULL",
  },
  "Doubly linked list": {
    algorithm: [
      "Each node has prev and next pointers.",
      "Link forward with next and backward with prev.",
      "Walk forward to the end, then walk backward using prev.",
    ],
    code: `#include <stdio.h>
struct Node { int data; struct Node *prev, *next; };
int main() {
    struct Node a = {10, NULL, NULL}, b = {20, NULL, NULL};
    a.next = &b; b.prev = &a;
    printf("Forward: %d %d\\n", a.data, a.next->data);
    printf("Backward: %d %d\\n", b.data, b.prev->data);
    return 0;
}`,
    output: "Forward: 10 20\nBackward: 20 10",
  },
  "Circular linked list": {
    algorithm: [
      "Link nodes like a singly linked list.",
      "Point the last node's next back to the first node (head).",
      "Stop traversal when you come back to head.",
    ],
    code: `#include <stdio.h>
struct Node { int data; struct Node *next; };
int main() {
    struct Node a = {10, NULL}, b = {20, NULL}, c = {30, NULL};
    a.next = &b; b.next = &c; c.next = &a; // circle back to head
    struct Node *temp = &a;
    do {
        printf("%d -> ", temp->data);
        temp = temp->next;
    } while (temp != &a);
    printf("(back to head)\\n");
    return 0;
}`,
    output: "10 -> 20 -> 30 -> (back to head)",
  },
  "Head pointer": {
    algorithm: [
      "Head pointer stores the address of the first node.",
      "Never lose head; use a temp pointer for walking.",
      "If head becomes NULL, the list is empty.",
    ],
    code: `#include <stdio.h>
struct Node { int data; struct Node *next; };
int main() {
    struct Node a = {10, NULL}, b = {20, NULL};
    a.next = &b;
    struct Node *head = &a; // head points to first node
    printf("Head data = %d\\n", head->data);
    printf("Second data = %d\\n", head->next->data);
    return 0;
}`,
    output: "Head data = 10\nSecond data = 20",
  },

  // ---- Module 3: Stacks and Queues ----
  "Stack LIFO": {
    algorithm: [
      "Push adds an item on the top of the stack.",
      "Pop removes the top item only.",
      "Last item pushed comes out first: LIFO.",
    ],
    code: `#include <stdio.h>
int stack[10], top = -1;
void push(int x) { stack[++top] = x; }
int pop() { return stack[top--]; }
int main() {
    push(10); push(20); push(30);
    printf("Pop: %d\\n", pop());
    printf("Pop: %d\\n", pop());
    printf("Top now: %d\\n", stack[top]);
    return 0;
}`,
    output: "Pop: 30\nPop: 20\nTop now: 10",
  },
  "Queue FIFO": {
    algorithm: [
      "Enqueue adds an item at the rear (back).",
      "Dequeue removes the item from the front.",
      "First item added comes out first: FIFO, like a ticket line.",
    ],
    code: `#include <stdio.h>
int queue[10], front = 0, rear = -1;
void enqueue(int x) { queue[++rear] = x; }
int dequeue() { return queue[front++]; }
int main() {
    enqueue(5); enqueue(7); enqueue(9);
    printf("Dequeue: %d\\n", dequeue());
    printf("Dequeue: %d\\n", dequeue());
    printf("Front now: %d\\n", queue[front]);
    return 0;
}`,
    output: "Dequeue: 5\nDequeue: 7\nFront now: 9",
  },
  "Overflow": {
    algorithm: [
      "Before push, check: is top already at the last index?",
      "If yes, stack is full. Print Overflow and do not push.",
      "If no, increase top and store the value.",
    ],
    code: `#include <stdio.h>
#define MAX 3
int stack[MAX], top = -1;
void push(int x) {
    if (top == MAX - 1) { printf("Overflow! Stack full\\n"); return; }
    stack[++top] = x;
    printf("Pushed %d\\n", x);
}
int main() {
    push(10); push(20); push(30); push(40);
    return 0;
}`,
    output: "Pushed 10\nPushed 20\nPushed 30\nOverflow! Stack full",
  },
  "Underflow": {
    algorithm: [
      "Before pop, check: is top == -1 (stack empty)?",
      "If yes, print Underflow and do not pop.",
      "If no, return the top value and decrease top.",
    ],
    code: `#include <stdio.h>
int stack[10], top = -1;
int pop() {
    if (top == -1) { printf("Underflow! Stack empty\\n"); return -1; }
    return stack[top--];
}
int main() {
    stack[++top] = 10;
    printf("Pop: %d\\n", pop());
    pop(); // stack is empty now
    return 0;
}`,
    output: "Pop: 10\nUnderflow! Stack empty",
  },
  "Circular queue": {
    algorithm: [
      "Use modulo (%) so rear wraps back to index 0 when it reaches the end.",
      "Empty places at the front are reused; no space is wasted.",
      "Queue is full when (rear + 1) % size == front.",
    ],
    code: `#include <stdio.h>
#define SIZE 4
int q[SIZE], front = 0, rear = -1, count = 0;
void enqueue(int x) { rear = (rear + 1) % SIZE; q[rear] = x; count++; }
int dequeue() { int x = q[front]; front = (front + 1) % SIZE; count--; return x; }
int main() {
    enqueue(10); enqueue(20); enqueue(30);
    printf("Out: %d\\n", dequeue());
    enqueue(40); enqueue(50); // 50 wraps to index 0
    printf("Front: %d, Rear index: %d\\n", q[front], rear);
    return 0;
}`,
    output: "Out: 10\nFront: 20, Rear index: 0",
  },

  // ---- Module 4: Searching, Sorting and Hashing ----
  "Linear search": {
    algorithm: [
      "Start from the first element (index 0).",
      "Compare each element with the target value.",
      "If equal, return the index. If loop ends, return -1 (not found).",
    ],
    code: `#include <stdio.h>
int linearSearch(int a[], int n, int target) {
    for (int i = 0; i < n; i++)
        if (a[i] == target) return i;
    return -1;
}
int main() {
    int a[5] = {10, 20, 30, 40, 50};
    printf("30 found at index %d\\n", linearSearch(a, 5, 30));
    printf("99 found at index %d\\n", linearSearch(a, 5, 99));
    return 0;
}`,
    output: "30 found at index 2\n99 found at index -1",
  },
  "Binary search": {
    algorithm: [
      "Array must be sorted. Set low = 0, high = n - 1.",
      "Find mid = (low + high) / 2 and compare a[mid] with target.",
      "Target smaller: high = mid - 1. Bigger: low = mid + 1. Repeat.",
    ],
    code: `#include <stdio.h>
int binarySearch(int a[], int n, int target) {
    int low = 0, high = n - 1;
    while (low <= high) {
        int mid = (low + high) / 2;
        if (a[mid] == target) return mid;
        if (target < a[mid]) high = mid - 1;
        else low = mid + 1;
    }
    return -1;
}
int main() {
    int a[7] = {10, 20, 30, 40, 50, 60, 70};
    printf("50 found at index %d\\n", binarySearch(a, 7, 50));
    return 0;
}`,
    output: "50 found at index 4",
  },
  "Bubble sort": {
    algorithm: [
      "Compare two neighbour elements.",
      "If left is bigger than right, swap them.",
      "Repeat passes; biggest element bubbles to the end each pass.",
    ],
    code: `#include <stdio.h>
int main() {
    int a[5] = {30, 10, 50, 20, 40};
    for (int i = 0; i < 4; i++)
        for (int j = 0; j < 4 - i; j++)
            if (a[j] > a[j + 1]) {
                int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
            }
    for (int i = 0; i < 5; i++) printf("%d ", a[i]);
    printf("\\n");
    return 0;
}`,
    output: "10 20 30 40 50",
  },
  "Hashing": {
    algorithm: [
      "Choose table size, for example 10.",
      "Compute index = key % size using the hash function.",
      "Store the key at that index; search uses the same formula.",
    ],
    code: `#include <stdio.h>
int main() {
    int table[10] = {0};
    int keys[3] = {25, 37, 41};
    for (int i = 0; i < 3; i++) {
        int index = keys[i] % 10; // hash function
        table[index] = keys[i];
        printf("Key %d stored at index %d\\n", keys[i], index);
    }
    return 0;
}`,
    output: "Key 25 stored at index 5\nKey 37 stored at index 7\nKey 41 stored at index 1",
  },
  "Collision": {
    algorithm: [
      "Collision: two keys give the same index, e.g. 25 and 35 both give 5.",
      "Linear probing: check next index (index + 1) % size.",
      "Store the key in the first empty place found.",
    ],
    code: `#include <stdio.h>
int main() {
    int table[10] = {0};
    int keys[2] = {25, 35}; // both hash to index 5
    for (int i = 0; i < 2; i++) {
        int index = keys[i] % 10;
        while (table[index] != 0) index = (index + 1) % 10; // probe next
        table[index] = keys[i];
        printf("Key %d stored at index %d\\n", keys[i], index);
    }
    return 0;
}`,
    output: "Key 25 stored at index 5\nKey 35 stored at index 6",
  },

  // ---- Module 5: Trees - BST, AVL and B-Trees ----
  "Binary tree": {
    algorithm: [
      "Each node has data, a left child and a right child (maximum 2 children).",
      "Create the root node first.",
      "Attach left and right child nodes to the root.",
    ],
    code: `#include <stdio.h>
struct Node { int data; struct Node *left, *right; };
int main() {
    struct Node root = {10, NULL, NULL};
    struct Node l = {5, NULL, NULL}, r = {15, NULL, NULL};
    root.left = &l; root.right = &r;
    printf("Root: %d\\n", root.data);
    printf("Left: %d, Right: %d\\n", root.left->data, root.right->data);
    return 0;
}`,
    output: "Root: 10\nLeft: 5, Right: 15",
  },
  "BST": {
    algorithm: [
      "BST rule: left child is smaller, right child is bigger than the node.",
      "Insert: start at root, go left if value is smaller, else go right.",
      "Repeat until an empty place is found, then insert there.",
    ],
    code: `#include <stdio.h>
#include <stdlib.h>
struct Node { int data; struct Node *left, *right; };
struct Node* insert(struct Node *root, int x) {
    if (root == NULL) {
        struct Node *n = malloc(sizeof(struct Node));
        n->data = x; n->left = n->right = NULL;
        return n;
    }
    if (x < root->data) root->left = insert(root->left, x);
    else root->right = insert(root->right, x);
    return root;
}
int main() {
    struct Node *root = NULL;
    root = insert(root, 50); root = insert(root, 30); root = insert(root, 70);
    printf("Root: %d, Left: %d, Right: %d\\n",
           root->data, root->left->data, root->right->data);
    return 0;
}`,
    output: "Root: 50, Left: 30, Right: 70",
  },
  "Traversals": {
    algorithm: [
      "Inorder: left subtree, root, right subtree (gives sorted order in BST).",
      "Preorder: root, left, right. Postorder: left, right, root.",
      "Use recursion: same steps for every subtree.",
    ],
    code: `#include <stdio.h>
struct Node { int data; struct Node *left, *right; };
void inorder(struct Node *r) {
    if (r == NULL) return;
    inorder(r->left);
    printf("%d ", r->data);
    inorder(r->right);
}
int main() {
    struct Node l = {30, NULL, NULL}, r = {70, NULL, NULL};
    struct Node root = {50, &l, &r};
    printf("Inorder: ");
    inorder(&root);
    printf("\\n");
    return 0;
}`,
    output: "Inorder: 30 50 70",
  },
  "AVL tree": {
    algorithm: [
      "AVL is a self-balancing BST: height difference (balance factor) is -1, 0 or 1.",
      "Inserting 10, 20, 30 in a line makes the tree unbalanced.",
      "One left rotation fixes it: 20 becomes root, 10 left, 30 right.",
    ],
    code: `#include <stdio.h>
struct Node { int data; struct Node *left, *right; };
int main() {
    // Unbalanced line 10 -> 20 -> 30, after left rotation:
    struct Node l = {10, NULL, NULL}, r = {30, NULL, NULL};
    struct Node root = {20, &l, &r};
    printf("After rotation root: %d\\n", root.data);
    printf("Left: %d, Right: %d (balanced)\\n", root.left->data, root.right->data);
    return 0;
}`,
    output: "After rotation root: 20\nLeft: 10, Right: 30 (balanced)",
  },
  "B-Tree": {
    algorithm: [
      "One B-Tree node stores many keys in sorted order (good for disk/database).",
      "Search inside a node by comparing keys from left to right.",
      "If key is smaller than a node key, go to that child pointer.",
    ],
    code: `#include <stdio.h>
int main() {
    int keys[3] = {10, 20, 30}; // one B-Tree node, sorted keys
    int target = 20, found = 0;
    for (int i = 0; i < 3; i++)
        if (keys[i] == target) found = 1;
    printf("Node keys: 10 20 30\\n");
    printf("Search 20: %s\\n", found ? "found" : "not found");
    return 0;
}`,
    output: "Node keys: 10 20 30\nSearch 20: found",
  },
};
