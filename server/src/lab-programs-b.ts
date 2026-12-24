// Full lab programs (Part B): Operating Systems 1-11 and Digital Circuits 1-9.
// Simple-English comments. Key format: "<subject-id>:<lab-number>".
export const LAB_PROGRAMS_B: Record<string, { language: string; algorithm: string[]; program: string; sampleInput: string; sampleOutput: string; explanation: string[] }> = {
  "operating-systems:1": {
    language: "Bash (Linux terminal)",
    algorithm: ["Open terminal and check who you are and where you are.", "Make a folder and files, then copy, move and read them.", "Check permission, process, disk and network commands.", "Search text, count lines, and remove the test folder safely."],
    program: `#!/bin/bash
# Lab 1: Basic Linux commands. Run one by one and see output.
whoami                 # Output: student
pwd                    # Output: /home/student
ls -l                  # List files with size and permission
mkdir oslab            # Make new folder named oslab
cd oslab               # Go inside oslab folder
touch notes.txt        # Make empty file
echo "Hello Linux" > notes.txt   # Write text into file
cat notes.txt          # Output: Hello Linux
cp notes.txt copy.txt  # Copy file
mv copy.txt backup.txt # Rename / move file
ls -l                  # Output shows notes.txt and backup.txt
chmod 644 notes.txt    # Owner read+write, others only read
head -1 notes.txt      # Show first line: Hello Linux
wc -l notes.txt        # Count lines. Output: 1 notes.txt
grep "Linux" notes.txt # Search word. Output: Hello Linux
date                   # Show current date and time
ps aux | head          # Show running processes (first lines)
df -h                  # Show free disk space in easy size
free -h                # Show RAM used and free
ip addr | head         # Show network address (IP)
history | tail         # Show last commands you typed
cd ..                  # Go back to home folder
rm -r oslab            # Remove test folder and its files
echo "Lab 1 done"      # Output: Lab 1 done`,
    sampleInput: "No input. Run commands in terminal one by one.",
    sampleOutput: "student\n/home/student\nHello Linux\n1 notes.txt\nHello Linux\nLab 1 done\n(Other lines like date, ps, df change on every computer.)",
    explanation: ["pwd, ls, cd help you move and see files and folders.", "cp copies, mv renames, rm removes. Be careful with rm.", "chmod changes permission: who can read, write, execute.", "ps, df, free, ip show process, disk, RAM and network."],
  },
  "operating-systems:2": {
    language: "Bash shell script",
    algorithm: ["Read name and number from user with read.", "Use if-elif-else to check pass, fail, or wrong marks.", "Show a menu and use case to run chosen option.", "Use for loop and while loop to print numbers."],
    program: `#!/bin/bash
# Lab 2: Shell program - read, if, menu, for loop
read -p "Enter your name: " name
read -p "Enter marks (0-100): " marks
echo "Hello $name"
if [ "$marks" -ge 40 ] && [ "$marks" -le 100 ]; then
  echo "Result: PASS"
elif [ "$marks" -ge 0 ] && [ "$marks" -lt 40 ]; then
  echo "Result: FAIL"
else
  echo "Result: Wrong marks"
fi
echo "Menu: 1=Date  2=Files  3=Numbers 1 to 5"
read -p "Enter choice: " choice
case $choice in
  1) date ;;
  2) ls -l ;;
  3)
    for i in 1 2 3 4 5; do
      echo "Number $i"
    done
    ;;
  *) echo "Wrong choice" ;;
esac
count=1
echo "While loop:"
while [ $count -le 3 ]; do
  echo "Count $count"
  count=$((count + 1))
done
echo "Program finished"`,
    sampleInput: "Enter your name: Amith\nEnter marks (0-100): 72\nEnter choice: 3",
    sampleOutput: "Hello Amith\nResult: PASS\nMenu: 1=Date  2=Files  3=Numbers 1 to 5\nNumber 1\nNumber 2\nNumber 3\nNumber 4\nNumber 5\nWhile loop:\nCount 1\nCount 2\nCount 3\nProgram finished",
    explanation: ["read takes input. $name means value stored in name.", "if checks condition. -ge means greater than or equal.", "case is easy menu choice, like switch in C.", "for and while repeat work. count increases to stop loop."],
  },
  "operating-systems:3": {
    language: "C",
    algorithm: ["Read number of processes and burst time of each.", "FCFS: run in arrival order. SJF: sort by burst time.", "Round Robin: give each process fixed time quantum.", "Waiting time = start time - arrival (arrival 0 here).", "Turnaround = waiting + burst. Print average of both."],
    program: `#include <stdio.h>
// Lab 3: CPU scheduling - FCFS, SJF, Round Robin
// Arrival time is 0 for all processes (simple lab version)
void show(char *name, int wt[], int tat[], int n) {
    float aw = 0, at = 0;
    printf("\\n%s\\nProcess  Waiting  Turnaround\\n", name);
    for (int i = 0; i < n; i++) {
        printf("P%d       %d        %d\\n", i + 1, wt[i], tat[i]);
        aw += wt[i]; at += tat[i];
    }
    printf("Average waiting = %.2f\\n", aw / n);
    printf("Average turnaround = %.2f\\n", at / n);
}
int main() {
    int n, bt[10], wt[10], tat[10], rem[10];
    printf("Enter number of processes: "); scanf("%d", &n);
    for (int i = 0; i < n; i++) {
        printf("Burst time P%d: ", i + 1); scanf("%d", &bt[i]);
    }
    // FCFS: first come, first served
    wt[0] = 0;
    for (int i = 1; i < n; i++) wt[i] = wt[i-1] + bt[i-1];
    for (int i = 0; i < n; i++) tat[i] = wt[i] + bt[i];
    show("FCFS", wt, tat, n);
    // SJF: shortest job first (sort copy of burst times)
    int s[10]; for (int i = 0; i < n; i++) s[i] = bt[i];
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            if (s[j] < s[i]) { int t = s[i]; s[i] = s[j]; s[j] = t; }
    wt[0] = 0;
    for (int i = 1; i < n; i++) wt[i] = wt[i-1] + s[i-1];
    for (int i = 0; i < n; i++) tat[i] = wt[i] + s[i];
    show("SJF (order is sorted burst order)", wt, tat, n);
    // Round Robin with quantum = 2
    int q = 2, time = 0, done = 0;
    for (int i = 0; i < n; i++) { rem[i] = bt[i]; wt[i] = 0; }
    printf("\\nRound Robin order (quantum=2): ");
    while (done < n) {
        for (int i = 0; i < n; i++) if (rem[i] > 0) {
            int run = rem[i] < q ? rem[i] : q;
            printf("P%d ", i + 1);
            time += run; rem[i] -= run;
            if (rem[i] == 0) { tat[i] = time; wt[i] = tat[i] - bt[i]; done++; }
        }
    }
    printf("\\n"); show("Round Robin", wt, tat, n);
    return 0;
}`,
    sampleInput: "3\n5\n3\n8",
    sampleOutput: "FCFS: waiting 0,5,8 avg 4.33; turnaround 5,8,16 avg 9.67\nSJF (3,5,8): waiting 0,3,8 avg 3.67; turnaround 3,8,16 avg 9.00\nRound Robin order: P1 P2 P3 P1 P2 P3 P1 P3 P3\nRound Robin waiting 7,6,8 avg 7.00; turnaround 12,9,16 avg 12.33",
    explanation: ["Burst time = CPU time a process needs to finish.", "FCFS is simple but long job makes others wait long.", "SJF gives less average waiting, but long job may starve.", "Round Robin gives fair turns, good for time sharing."],
  },
  "operating-systems:4": {
    language: "C (Linux)",
    algorithm: ["Call fork(). It makes a copy process called child.", "fork returns 0 in child and child PID in parent.", "Child prints its PID and parent PID, then exits.", "Parent waits with wait() so child finishes first."],
    program: `#include <stdio.h>
#include <unistd.h>
#include <sys/wait.h>
#include <stdlib.h>
// Lab 4: fork() - create child process
int main() {
    printf("Before fork: my PID = %d\\n", getpid());
    pid_t pid = fork();   // One process becomes two
    if (pid < 0) {
        printf("Fork failed\\n");
        return 1;
    } else if (pid == 0) {
        // This part runs only in CHILD process
        printf("Child: my PID = %d\\n", getpid());
        printf("Child: my parent PID = %d\\n", getppid());
        printf("Child: doing my work...\\n");
        sleep(1);
        printf("Child: work done, exiting\\n");
        exit(0);
    } else {
        // This part runs only in PARENT process
        printf("Parent: my PID = %d\\n", getpid());
        printf("Parent: child PID = %d\\n", pid);
        printf("Parent: waiting for child...\\n");
        int status;
        wait(&status);    // Wait till child ends
        printf("Parent: child finished\\n");
    }
    printf("End of program (PID %d)\\n", getpid());
    return 0;
}
// Compile: gcc fork.c -o fork   Run: ./fork`,
    sampleInput: "No input. Compile and run on Linux.",
    sampleOutput: "Before fork: my PID = 2100\nParent: my PID = 2100\nParent: child PID = 2101\nParent: waiting for child...\nChild: my PID = 2101\nChild: my parent PID = 2100\nChild: doing my work...\nChild: work done, exiting\nParent: child finished\nEnd of program (PID 2100)\n(PID numbers change every run. Order of first lines may change.)",
    explanation: ["PID is unique number of a process, like roll number.", "After fork, parent and child run same code separately.", "wait() stops zombie process (dead child not cleaned).", "Real use: shell makes child process for every command."],
  },
  "operating-systems:5": {
    language: "C (POSIX threads)",
    algorithm: ["Write thread function that prints message and adds numbers.", "Create two threads with pthread_create().", "Pass different number to each thread as argument.", "Join both threads so main waits for them to finish."],
    program: `#include <stdio.h>
#include <pthread.h>
// Lab 5: POSIX threads (pthread)
// Compile: gcc thread.c -o thread -lpthread
void *worker(void *arg) {
    int id = *(int *)arg;       // Get thread number
    long sum = 0;
    for (int i = 1; i <= 5; i++) {
        sum += i;
        printf("Thread %d: i=%d sum=%ld\\n", id, i, sum);
    }
    printf("Thread %d finished, final sum=%ld\\n", id, sum);
    return NULL;
}
int main() {
    pthread_t t1, t2;           // Thread IDs
    int a = 1, b = 2;
    printf("Main: creating 2 threads\\n");
    pthread_create(&t1, NULL, worker, &a);
    pthread_create(&t2, NULL, worker, &b);
    // Main waits here till both threads finish
    pthread_join(t1, NULL);
    pthread_join(t2, NULL);
    printf("Main: both threads done\\n");
    return 0;
}
// Note: lines of Thread 1 and Thread 2 can mix.
// This mixing is normal. Both run at same time.`,
    sampleInput: "No input. Compile with -lpthread and run.",
    sampleOutput: "Main: creating 2 threads\nThread 1: i=1 sum=1\nThread 2: i=1 sum=1\n... (lines may mix) ...\nThread 1 finished, final sum=15\nThread 2 finished, final sum=15\nMain: both threads done",
    explanation: ["Thread is small unit of work inside one process.", "Threads share memory, so they are lighter than processes.", "pthread_create starts thread, pthread_join waits for it.", "Real use: browser tab, download + play video together."],
  },
  "operating-systems:6": {
    language: "C (Linux pipe IPC)",
    algorithm: ["Create pipe with pipe(fd). fd[0] read end, fd[1] write end.", "Fork child process.", "Parent writes message into pipe and closes write end.", "Child reads message from pipe and prints it."],
    program: `#include <stdio.h>
#include <unistd.h>
#include <string.h>
#include <sys/wait.h>
// Lab 6: IPC using pipe - parent sends, child receives
int main() {
    int fd[2];
    char msg[] = "Hello child, this is parent";
    char buffer[100];
    if (pipe(fd) == -1) {       // Create pipe
        printf("Pipe failed\\n");
        return 1;
    }
    pid_t pid = fork();
    if (pid == 0) {
        // CHILD: only reads
        close(fd[1]);           // Close write end
        int n = read(fd[0], buffer, sizeof(buffer) - 1);
        buffer[n] = '\\0';       // End the string
        printf("Child received: %s\\n", buffer);
        close(fd[0]);
    } else {
        // PARENT: only writes
        close(fd[0]);           // Close read end
        write(fd[1], msg, strlen(msg));
        printf("Parent sent: %s\\n", msg);
        close(fd[1]);           // Reader now gets end signal
        wait(NULL);             // Wait for child
        printf("Parent: done\\n");
    }
    return 0;
}
// Pipe is one-way, like water pipe: one side in, one side out.`,
    sampleInput: "No input. Compile and run on Linux.",
    sampleOutput: "Parent sent: Hello child, this is parent\nChild received: Hello child, this is parent\nParent: done\n(First two lines may swap order - both run together.)",
    explanation: ["IPC means processes talk and share data safely.", "Pipe data flows one way only: write end to read end.", "Close unused ends, else read may wait forever.", "Shell pipe ls | grep txt uses same idea."],
  },
  "operating-systems:7": {
    language: "C (mutex + semaphore)",
    algorithm: ["Two threads increase same shared counter many times.", "Mutex lock allows only one thread in critical section.", "Semaphore allows limited threads, here 2 at a time.", "Final counter must be exact: no lost update."],
    program: `#include <stdio.h>
#include <pthread.h>
#include <semaphore.h>
// Lab 7: Mutex and semaphore synchronization
// Compile: gcc sync.c -o sync -lpthread
int counter = 0;                       // Shared variable
pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;
sem_t sem;                             // Counting semaphore
void *increment(void *arg) {
    for (int i = 0; i < 10000; i++) {
        pthread_mutex_lock(&lock);     // Enter critical section
        counter++;                     // Only one thread here
        pthread_mutex_unlock(&lock);   // Leave critical section
    }
    return NULL;
}
void *limited(void *arg) {
    int id = *(int *)arg;
    sem_wait(&sem);                    // Take one permit
    printf("Thread %d entered (max 2 inside)\\n", id);
    printf("Thread %d leaving\\n", id);
    sem_post(&sem);                    // Return permit
    return NULL;
}
int main() {
    pthread_t t1, t2;
    pthread_create(&t1, NULL, increment, NULL);
    pthread_create(&t2, NULL, increment, NULL);
    pthread_join(t1, NULL);
    pthread_join(t2, NULL);
    printf("Counter = %d (expected 20000)\\n", counter);
    sem_init(&sem, 0, 2);              // 2 permits
    int ids[4] = {1, 2, 3, 4};
    pthread_t th[4];
    for (int i = 0; i < 4; i++)
        pthread_create(&th[i], NULL, limited, &ids[i]);
    for (int i = 0; i < 4; i++) pthread_join(th[i], NULL);
    sem_destroy(&sem);
    printf("Done: no race condition\\n");
    return 0;
}`,
    sampleInput: "No input. Compile with -lpthread and run.",
    sampleOutput: "Counter = 20000 (expected 20000)\nThread 1 entered (max 2 inside)\nThread 1 leaving\n... other threads ...\nDone: no race condition",
    explanation: ["Race condition: result depends on who runs first. Wrong.", "Critical section = code touching shared data.", "Mutex is like one key: only key holder enters room.", "Semaphore with 2 permits allows 2 threads together."],
  },
  "operating-systems:8": {
    language: "C",
    algorithm: ["Store Allocation, Max and Available resources.", "Need = Max - Allocation for every process.", "Find process whose Need is less or equal Available.", "Run it, return its Allocation to Available, repeat.", "If all run, state is safe. Else deadlock may happen."],
    program: `#include <stdio.h>
// Lab 8: Banker's Algorithm - deadlock avoidance
// 5 processes, 3 resources (A, B, C)
int main() {
    int n = 5, m = 3;
    int alloc[5][3] = {{0,1,0},{2,0,0},{3,0,2},{2,1,1},{0,0,2}};
    int max[5][3]   = {{7,5,3},{3,2,2},{9,0,2},{2,2,2},{4,3,3}};
    int avail[3] = {3,3,2};
    int need[5][3], finish[5] = {0,0,0,0,0};
    printf("Need matrix (Max - Allocation):\\n");
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < m; j++) {
            need[i][j] = max[i][j] - alloc[i][j];
            printf("%d ", need[i][j]);
        }
        printf("\\n");
    }
    printf("Safe sequence: ");
    int done = 0;
    while (done < n) {
        int found = 0;
        for (int i = 0; i < n; i++) if (!finish[i]) {
            int ok = 1;
            for (int j = 0; j < m; j++)
                if (need[i][j] > avail[j]) ok = 0;
            if (ok) {
                printf("P%d ", i);
                for (int j = 0; j < m; j++) avail[j] += alloc[i][j];
                finish[i] = 1; done++; found = 1;
            }
        }
        if (!found) break;       // No process can run
    }
    if (done == n) printf("\\nSystem is in SAFE state\\n");
    else printf("\\nSystem is NOT safe. Deadlock may occur\\n");
    return 0;
}`,
    sampleInput: "No input. Values are fixed in program (classic textbook example).",
    sampleOutput: "Need matrix (Max - Allocation):\n7 4 3\n1 2 2\n6 0 0\n0 1 1\n4 3 1\nSafe sequence: P1 P3 P4 P0 P2\nSystem is in SAFE state",
    explanation: ["Banker gives loan only if safe return is possible.", "Need tells extra resources process may still ask.", "Finished process returns all its resources to Available.", "Safe sequence proves all can finish: no deadlock."],
  },
  "operating-systems:9": {
    language: "C",
    algorithm: ["Read page reference string and number of frames.", "FIFO: replace oldest loaded page. LRU: replace least recently used.", "Optimal: replace page not used for longest future time.", "Count page fault when page is not in frames."],
    program: `#include <stdio.h>
// Lab 9: Page replacement - FIFO, LRU, Optimal
int pages[20], n, frames;
int inFrames(int f[], int p) {
    for (int i = 0; i < frames; i++) if (f[i] == p) return 1;
    return 0;
}
int fifo() {
    int f[10], faults = 0, next = 0;
    for (int i = 0; i < frames; i++) f[i] = -1;
    for (int i = 0; i < n; i++) if (!inFrames(f, pages[i])) {
        f[next] = pages[i];            // Replace oldest slot
        next = (next + 1) % frames;
        faults++;
    }
    return faults;
}
int lru() {
    int f[10], used[10], faults = 0;
    for (int i = 0; i < frames; i++) { f[i] = -1; used[i] = -1; }
    for (int i = 0; i < n; i++) {
        int hit = -1;
        for (int j = 0; j < frames; j++) if (f[j] == pages[i]) hit = j;
        if (hit >= 0) { used[hit] = i; continue; }
        int victim = 0;                // Least recently used slot
        for (int j = 1; j < frames; j++) if (used[j] < used[victim]) victim = j;
        f[victim] = pages[i]; used[victim] = i; faults++;
    }
    return faults;
}
int optimal() {
    int f[10], faults = 0;
    for (int i = 0; i < frames; i++) f[i] = -1;
    for (int i = 0; i < n; i++) if (!inFrames(f, pages[i])) {
        int victim = 0, farthest = -1;
        for (int j = 0; j < frames; j++) {
            int nextUse = 999;
            for (int k = i + 1; k < n; k++)
                if (pages[k] == f[j]) { nextUse = k; break; }
            if (nextUse > farthest) { farthest = nextUse; victim = j; }
        }
        f[victim] = pages[i]; faults++;
    }
    return faults;
}
int main() {
    printf("Enter number of pages: "); scanf("%d", &n);
    printf("Enter pages: ");
    for (int i = 0; i < n; i++) scanf("%d", &pages[i]);
    printf("Enter frames: "); scanf("%d", &frames);
    printf("FIFO page faults    = %d\\n", fifo());
    printf("LRU page faults     = %d\\n", lru());
    printf("Optimal page faults = %d\\n", optimal());
    return 0;
}`,
    sampleInput: "6\n7 0 1 2 0 3\n3",
    sampleOutput: "FIFO page faults    = 5\nLRU page faults     = 5\nOptimal page faults = 5",
    explanation: ["Frame is fixed slot in RAM where one page can stay.", "Page fault: needed page not in RAM, load from disk.", "Optimal gives minimum faults but needs future knowledge.", "LRU is practical: recent pages will likely be used again."],
  },
  "operating-systems:10": {
    language: "C",
    algorithm: ["Read disk requests and starting head position.", "FCFS: serve in given order, add distance each time.", "SSTF: always serve nearest request from head.", "SCAN: move one direction serving, then reverse.", "Print total head movement. Smaller is better."],
    program: `#include <stdio.h>
#include <stdlib.h>
// Lab 10: Disk scheduling - FCFS, SSTF, SCAN
int req[20], n, head;
int fcfs() {
    int total = 0, cur = head;
    printf("FCFS order: ");
    for (int i = 0; i < n; i++) {
        printf("%d ", req[i]);
        total += abs(req[i] - cur);
        cur = req[i];
    }
    printf("\\n");
    return total;
}
int sstf() {
    int done[20] = {0}, total = 0, cur = head;
    printf("SSTF order: ");
    for (int c = 0; c < n; c++) {
        int best = -1;
        for (int i = 0; i < n; i++) if (!done[i])
            if (best == -1 || abs(req[i]-cur) < abs(req[best]-cur)) best = i;
        printf("%d ", req[best]);
        total += abs(req[best] - cur);
        cur = req[best]; done[best] = 1;
    }
    printf("\\n");
    return total;
}
int scan() {  // Move towards larger track first, disk size 200
    int s[20], total = 0, cur = head;
    for (int i = 0; i < n; i++) s[i] = req[i];
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            if (s[j] < s[i]) { int t = s[i]; s[i] = s[j]; s[j] = t; }
    printf("SCAN order: ");
    for (int i = 0; i < n; i++) if (s[i] >= head) {
        printf("%d ", s[i]); total += abs(s[i] - cur); cur = s[i];
    }
    total += abs(199 - cur); cur = 199;   // Go to end
    for (int i = n - 1; i >= 0; i--) if (s[i] < head) {
        printf("%d ", s[i]); total += abs(s[i] - cur); cur = s[i];
    }
    printf("\\n");
    return total;
}
int main() {
    printf("Enter number of requests: "); scanf("%d", &n);
    printf("Enter requests: ");
    for (int i = 0; i < n; i++) scanf("%d", &req[i]);
    printf("Enter head position: "); scanf("%d", &head);
    printf("FCFS total head movement = %d\\n", fcfs());
    printf("SSTF total head movement = %d\\n", sstf());
    printf("SCAN total head movement = %d\\n", scan());
    return 0;
}`,
    sampleInput: "8\n98 183 37 122 14 124 65 67\n53",
    sampleOutput: "FCFS order: 98 183 37 122 14 124 65 67\nFCFS total head movement = 640\nSSTF order: 65 67 37 14 98 122 124 183\nSSTF total head movement = 236\nSCAN order: 65 67 98 122 124 183 37 14\nSCAN total head movement = 331",
    explanation: ["Head movement is distance disk arm travels. Less is faster.", "FCFS is fair but arm jumps here and there. Slow.", "SSTF is fast but far requests may wait very long.", "SCAN is like lift: goes one way, then comes back."],
  },
  "operating-systems:11": {
    language: "C",
    algorithm: ["Show menu: scheduling, memory, disk, exit.", "Choice 1 runs FCFS scheduling and average waiting.", "Choice 2 runs FIFO page replacement and faults.", "Choice 3 runs FCFS disk scheduling and movement.", "Repeat menu till user chooses exit."],
    program: `#include <stdio.h>
#include <stdlib.h>
// Lab 11: Mini OS Simulator - 3 modules in one menu
void scheduling() {
    int n, bt[10], wt = 0, totalWt = 0;
    printf("Processes: "); scanf("%d", &n);
    for (int i = 0; i < n; i++) {
        printf("Burst P%d: ", i + 1); scanf("%d", &bt[i]);
    }
    printf("FCFS order: ");
    for (int i = 0; i < n; i++) {
        printf("P%d(wait %d) ", i + 1, wt);
        totalWt += wt; wt += bt[i];
    }
    printf("\\nAverage waiting = %.2f\\n", (float)totalWt / n);
}
void memory() {
    int pages[] = {7,0,1,2,0,3}, frames[3] = {-1,-1,-1};
    int faults = 0, next = 0;
    for (int i = 0; i < 6; i++) {
        int hit = 0;
        for (int j = 0; j < 3; j++) if (frames[j] == pages[i]) hit = 1;
        if (!hit) { frames[next] = pages[i]; next = (next+1)%3; faults++; }
        printf("Page %d -> frames [%d %d %d]\\n",
               pages[i], frames[0], frames[1], frames[2]);
    }
    printf("FIFO page faults = %d\\n", faults);
}
void disk() {
    int req[] = {98,183,37,122,14,124,65,67}, cur = 53, total = 0;
    printf("Disk FCFS from head 53: ");
    for (int i = 0; i < 8; i++) {
        printf("%d ", req[i]);
        total += abs(req[i] - cur); cur = req[i];
    }
    printf("\\nTotal head movement = %d\\n", total);
}
int main() {
    int choice;
    do {
        printf("\\n=== Mini OS Simulator ===\\n");
        printf("1 CPU Scheduling\\n2 Memory (Paging)\\n");
        printf("3 Disk Scheduling\\n4 Exit\\nChoice: ");
        scanf("%d", &choice);
        switch (choice) {
            case 1: scheduling(); break;
            case 2: memory(); break;
            case 3: disk(); break;
            case 4: printf("Bye\\n"); break;
            default: printf("Wrong choice\\n");
        }
    } while (choice != 4);
    return 0;
}`,
    sampleInput: "1\n3\n5 3 8\n2\n3\n4",
    sampleOutput: "=== Mini OS Simulator ===\nFCFS order: P1(wait 0) P2(wait 5) P3(wait 8)\nAverage waiting = 4.33\nPage 7 -> frames [7 -1 -1] ... FIFO page faults = 5\nDisk FCFS from head 53: 98 183 37 122 14 124 65 67\nTotal head movement = 640\nBye",
    explanation: ["Real OS does scheduling, memory and disk work together.", "Menu + switch connects small modules into one program.", "Each function is one OS job. Easy to test separately.", "Extend it: add SJF, LRU, SSTF from earlier labs."],
  },
  "digital-circuits:1": {
    language: "Verilog + testbench",
    algorithm: ["Half adder: Sum = A XOR B, Carry = A AND B.", "Full adder adds A, B and carry-in Cin.", "Half subtractor: Diff = A XOR B, Borrow = (not A) AND B.", "Full subtractor subtracts B and borrow-in from A.", "Testbench gives all input combinations and prints output."],
    program: `// Lab 1: Half / Full Adder and Subtractor
// Half Adder truth table:  A B | Sum Carry
//   0 0 | 0 0    0 1 | 1 0    1 0 | 1 0    1 1 | 0 1
// Half Subtractor:         A B | Diff Borrow
//   0 0 | 0 0    0 1 | 1 1    1 0 | 1 0    1 1 | 0 0
module half_adder(input a, b, output sum, carry);
  assign sum = a ^ b;          // XOR gate
  assign carry = a & b;        // AND gate
endmodule
module full_adder(input a, b, cin, output sum, cout);
  assign sum = a ^ b ^ cin;
  assign cout = (a & b) | (b & cin) | (a & cin);
endmodule
module half_sub(input a, b, output diff, borrow);
  assign diff = a ^ b;
  assign borrow = (~a) & b;
endmodule
module full_sub(input a, b, bin, output diff, bout);
  assign diff = a ^ b ^ bin;
  assign bout = ((~a) & b) | ((~(a ^ b)) & bin);
endmodule
module tb;
  reg a, b, c;
  wire hs, hc, fs, fc, hd, hb, fd, fb;
  half_adder HA(a, b, hs, hc);
  full_adder FA(a, b, c, fs, fc);
  half_sub HS(a, b, hd, hb);
  full_sub FS(a, b, c, fd, fb);
  integer i;
  initial begin
    $display("A B Cin | HSum HCarry FSum FCarry HDiff HBor FDiff FBor");
    for (i = 0; i < 8; i = i + 1) begin
      {a, b, c} = i; #10;
      $display("%b %b  %b  |  %b     %b     %b     %b     %b    %b    %b    %b",
               a, b, c, hs, hc, fs, fc, hd, hb, fd, fb);
    end
    $finish;
  end
endmodule`,
    sampleInput: "Testbench gives A,B,Cin = 000 to 111 automatically.",
    sampleOutput: "A B Cin | HSum HCarry FSum FCarry HDiff HBor FDiff FBor\n0 0  0  |  0     0     0     0     0    0    0    0\n0 1  0  |  1     0     1     0     1    1    1    1\n1 1  1  |  0     1     1     1     0    0    1    1\n(all 8 rows printed; check with truth table)",
    explanation: ["Adder is heart of calculator and CPU ALU.", "Full adder chain makes 4-bit, 8-bit adders.", "Borrow means we took 1 from next higher bit.", "XOR gives 1 only when inputs are different."],
  },
  "digital-circuits:2": {
    language: "Verilog + testbench",
    algorithm: ["4:1 MUX: select lines S1 S0 choose one of 4 inputs.", "Output Y equals selected input D0, D1, D2 or D3.", "1:4 DEMUX: one input goes to selected output only.", "Other DEMUX outputs stay 0.", "Testbench checks every select combination."],
    program: `// Lab 2: 4:1 Multiplexer (MUX) and 1:4 Demultiplexer (DEMUX)
// MUX truth table: S1 S0 | Y      DEMUX: S1 S0 | Y3 Y2 Y1 Y0
//   0  0 | D0    0  1 | D1          0  0 | 0 0 0 Din
//   1  0 | D2    1  1 | D3          1  1 | Din 0 0 0
module mux4(input [3:0] d, input [1:0] s, output y);
  assign y = (s == 2'b00) ? d[0] :
             (s == 2'b01) ? d[1] :
             (s == 2'b10) ? d[2] : d[3];
endmodule
module demux4(input din, input [1:0] s, output [3:0] y);
  assign y = (s == 2'b00) ? {3'b000, din} :
             (s == 2'b01) ? {2'b00, din, 1'b0} :
             (s == 2'b10) ? {1'b0, din, 2'b00} :
                             {din, 3'b000};
endmodule
module tb;
  reg [3:0] d;
  reg [1:0] s;
  reg din;
  wire y;
  wire [3:0] dy;
  mux4 M(d, s, y);
  demux4 DM(din, s, dy);
  integer i;
  initial begin
    d = 4'b1010;       // D3=1 D2=0 D1=1 D0=0
    din = 1'b1;
    $display("S1 S0 | MUX Y | DEMUX Y3Y2Y1Y0");
    for (i = 0; i < 4; i = i + 1) begin
      s = i; #10;
      $display(" %b  %b |   %b   |     %b", s[1], s[0], y, dy);
    end
    $finish;
  end
endmodule
// Real use: MUX selects one data source, like TV channel select.`,
    sampleInput: "D = 1010, Din = 1, S changes 00,01,10,11.",
    sampleOutput: "S1 S0 | MUX Y | DEMUX Y3Y2Y1Y0\n 0  0 |   0   |     0001\n 0  1 |   1   |     0010\n 1  0 |   0   |     0100\n 1  1 |   1   |     1000",
    explanation: ["MUX: many inputs, one output. Select line is boss.", "DEMUX is reverse: one input, many outputs.", "2 select lines choose among 4 lines. 3 lines choose 8.", "Used in data routing, ALU, memory and communication."],
  },
  "digital-circuits:3": {
    language: "Verilog + testbench",
    algorithm: ["8:3 encoder: one active input line gives 3-bit code.", "Example input D5 active gives output 101 (5 in binary).", "3:8 decoder: 3-bit code makes one output line active.", "Enable pin: decoder works only when EN = 1.", "Testbench checks all codes 0 to 7."],
    program: `// Lab 3: 8:3 Encoder and 3:8 Decoder
// Encoder: D7..D0 one hot -> code.  D0=000 D1=001 ... D7=111
// Decoder: code 000 -> Y0=1, 001 -> Y1=1, ... 111 -> Y7=1
module encoder8(input [7:0] d, output reg [2:0] code,
                output reg valid);
  always @(*) begin
    valid = 1'b1;
    case (d)
      8'b00000001: code = 3'd0;
      8'b00000010: code = 3'd1;
      8'b00000100: code = 3'd2;
      8'b00001000: code = 3'd3;
      8'b00010000: code = 3'd4;
      8'b00100000: code = 3'd5;
      8'b01000000: code = 3'd6;
      8'b10000000: code = 3'd7;
      default: begin code = 3'd0; valid = 1'b0; end
    endcase
  end
endmodule
module decoder3(input [2:0] code, input en,
                output reg [7:0] y);
  always @(*) begin
    if (!en) y = 8'b00000000;
    else y = 8'b00000001 << code;  // Shift 1 to code position
  end
endmodule
module tb;
  reg [7:0] d;
  reg [2:0] code_in;
  wire [2:0] code;
  wire valid;
  wire [7:0] y;
  encoder8 E(d, code, valid);
  decoder3 D(code_in, 1'b1, y);
  integer i;
  initial begin
    $display("Input D      | Code | Decoder Y");
    for (i = 0; i < 8; i = i + 1) begin
      d = 8'b00000001 << i;
      code_in = i; #10;
      $display("%b | %b (%0d) | %b", d, code, code, y);
    end
    $finish;
  end
endmodule`,
    sampleInput: "Encoder input one-hot D0 to D7; decoder code 000 to 111.",
    sampleOutput: "Input D      | Code | Decoder Y\n00000001 | 000 (0) | 00000001\n00000010 | 001 (1) | 00000010\n00100000 | 101 (5) | 00100000\n10000000 | 111 (7) | 10000000\n(all 8 rows printed)",
    explanation: ["Encoder squeezes many lines into small binary code.", "Decoder expands code back to one active line.", "Priority encoder picks highest input if many are active.", "Decoder used in memory chip select and 7-segment display."],
  },
  "digital-circuits:4": {
    language: "Verilog + testbench",
    algorithm: ["SR flip-flop: S sets Q=1, R resets Q=0, S=R=1 invalid.", "JK flip-flop: J=K=1 toggles Q. No invalid state.", "D flip-flop: Q copies D at clock edge. Used in registers.", "NOR latch: active-high S,R. NAND latch: active-low inputs.", "Testbench gives clock and checks Q after each edge."],
    program: `// Lab 4: SR, JK, D flip-flops (NAND / NOR latch idea)
// SR (NOR latch, active high): S R | Qnext
//   0 0 hold   0 1 reset 0   1 0 set 1   1 1 INVALID
// NAND latch is same but inputs are active LOW (Sbar, Rbar).
// JK: J K | Qnext: 00 hold, 01 reset, 10 set, 11 toggle
// D : Qnext = D at rising clock edge
module sr_ff(input s, r, clk, output reg q);
  always @(posedge clk) begin
    if (s && !r) q <= 1'b1;
    else if (!s && r) q <= 1'b0;
    else if (s && r) q <= 1'bx;   // Invalid
    // s=0,r=0 : hold old value
  end
endmodule
module jk_ff(input j, k, clk, output reg q);
  always @(posedge clk) begin
    case ({j, k})
      2'b00: q <= q;        // Hold
      2'b01: q <= 1'b0;     // Reset
      2'b10: q <= 1'b1;     // Set
      2'b11: q <= ~q;       // Toggle
    endcase
  end
endmodule
module d_ff(input d, clk, output reg q);
  always @(posedge clk) q <= d;
endmodule
module tb;
  reg clk = 0, s, r, j, k, d;
  wire qs, qj, qd;
  sr_ff SR(s, r, clk, qs);
  jk_ff JK(j, k, clk, qj);
  d_ff DF(d, clk, qd);
  always #5 clk = ~clk;     // Clock period 10
  initial begin
    s=1; r=0; j=1; k=0; d=1; #12;
    $display("Set:    Qsr=%b Qjk=%b Qd=%b", qs, qj, qd);
    s=0; r=1; j=0; k=1; d=0; #10;
    $display("Reset:  Qsr=%b Qjk=%b Qd=%b", qs, qj, qd);
    s=0; r=0; j=1; k=1; d=1; #10;
    $display("Toggle: Qsr=%b Qjk=%b Qd=%b", qs, qj, qd);
    s=0; r=0; j=1; k=1; d=0; #10;
    $display("Toggle: Qsr=%b Qjk=%b Qd=%b", qs, qj, qd);
    $finish;
  end
endmodule`,
    sampleInput: "Clock running. Inputs: set, then reset, then JK toggle twice.",
    sampleOutput: "Set:    Qsr=1 Qjk=1 Qd=1\nReset:  Qsr=0 Qjk=0 Qd=0\nToggle: Qsr=0 Qjk=1 Qd=1\nToggle: Qsr=0 Qjk=0 Qd=0",
    explanation: ["Flip-flop stores 1 bit. It is basic memory cell.", "Latch works on level, flip-flop works on clock edge.", "JK fixes SR invalid state by toggling instead.", "D flip-flop is most used: registers, counters, RAM."],
  },
  "digital-circuits:5": {
    language: "Verilog + testbench",
    algorithm: ["4-bit register stores bits Q3 Q2 Q1 Q0.", "Mode 00 hold, 01 shift right, 10 shift left, 11 load.", "Serial input enters from one side during shift.", "Parallel load copies all 4 input bits at once.", "Testbench loads 1010, shifts right, then left."],
    program: `// Lab 5: 4-bit Bidirectional (left/right) Shift Register
// Mode: 00=Hold  01=Shift Right  10=Shift Left  11=Parallel Load
module shift_reg(input clk, reset, input [1:0] mode,
                 input [3:0] din, input sin,
                 output reg [3:0] q);
  always @(posedge clk or posedge reset) begin
    if (reset) q <= 4'b0000;
    else begin
      case (mode)
        2'b00: q <= q;                    // Hold
        2'b01: q <= {sin, q[3:1]};        // Right: sin enters MSB
        2'b10: q <= {q[2:0], sin};        // Left: sin enters LSB
        2'b11: q <= din;                  // Parallel load
      endcase
    end
  end
endmodule
module tb;
  reg clk = 0, reset, sin;
  reg [1:0] mode;
  reg [3:0] din;
  wire [3:0] q;
  shift_reg SR(clk, reset, mode, din, sin, q);
  always #5 clk = ~clk;
  initial begin
    reset = 1; mode = 0; din = 0; sin = 0; #12;
    reset = 0;
    mode = 2'b11; din = 4'b1010; #10;
    $display("Load 1010      Q = %b", q);
    mode = 2'b01; sin = 1; #10;
    $display("Shift right 1  Q = %b", q);
    mode = 2'b01; sin = 0; #10;
    $display("Shift right 0  Q = %b", q);
    mode = 2'b10; sin = 1; #10;
    $display("Shift left 1   Q = %b", q);
    mode = 2'b00; #10;
    $display("Hold           Q = %b", q);
    $finish;
  end
endmodule
// Shift left = multiply by 2. Shift right = divide by 2.`,
    sampleInput: "Reset, load 1010, shift right with 1, right with 0, left with 1.",
    sampleOutput: "Load 1010      Q = 1010\nShift right 1  Q = 1101\nShift right 0  Q = 0110\nShift left 1   Q = 1101\nHold           Q = 1101",
    explanation: ["Shift register moves bits one step per clock pulse.", "Serial to parallel conversion uses shift register.", "Bidirectional means shift left or right, mode decides.", "Used in UART, SPI, LED moving display, multiplication."],
  },
  "digital-circuits:6": {
    language: "Verilog + testbench",
    algorithm: ["Synchronous counter: all flip-flops get same clock.", "It counts 0 to 15, then back to 0. Enable can pause it.", "Asynchronous (ripple) counter: clock of next FF is Q of previous.", "Ripple is simple but delay adds up stage by stage.", "Testbench runs clock and prints count each step."],
    program: `// Lab 6: 4-bit Synchronous and Asynchronous Counters
module sync_counter(input clk, reset, en,
                    output reg [3:0] q);
  always @(posedge clk or posedge reset) begin
    if (reset) q <= 4'd0;
    else if (en) q <= q + 1;   // All bits change together
  end
endmodule
// Ripple counter using T flip-flops (toggle on falling edge)
module t_ff(input clk, reset, output reg q);
  always @(negedge clk or posedge reset)
    if (reset) q <= 1'b0; else q <= ~q;
endmodule
module async_counter(input clk, reset, output [3:0] q);
  t_ff f0(clk, reset, q[0]);    // LSB toggles every clock
  t_ff f1(q[0], reset, q[1]);   // Clocked by previous Q
  t_ff f2(q[1], reset, q[2]);
  t_ff f3(q[2], reset, q[3]);   // MSB toggles slowest
endmodule
module tb;
  reg clk = 0, reset;
  wire [3:0] qs, qa;
  sync_counter SC(clk, reset, 1'b1, qs);
  async_counter AC(clk, reset, qa);
  always #5 clk = ~clk;
  integer i;
  initial begin
    reset = 1; #12; reset = 0;
    $display("Sync  Async");
    for (i = 0; i < 18; i = i + 1) begin
      #10 $display("%0d (%b)  %0d (%b)", qs, qs, qa, qa);
    end
    $finish;
  end
endmodule
// Both count 0,1,2,...15,0,1... Timing inside is different.`,
    sampleInput: "Reset then 18 clock pulses, enable = 1.",
    sampleOutput: "Sync  Async\n1 (0001)  1 (0001)\n2 (0010)  2 (0010)\n...\n15 (1111)  15 (1111)\n0 (0000)  0 (0000)\n1 (0001)  1 (0001)",
    explanation: ["4-bit counter has 16 states: 0 to 15.", "Sync counter is fast and clean for big circuits.", "Ripple counter has propagation delay problem.", "Counters used in clock, timer, frequency divider."],
  },
  "digital-circuits:7": {
    language: "8051 Assembly",
    algorithm: ["Data transfer: MOV copies data between A, registers, memory.", "Arithmetic: ADD, SUBB, INC, MUL, DIV work on accumulator.", "Logic: ANL, ORL, XRL, CPL, RL, RR change bits.", "Store each result in RAM so we can check in simulator.", "End with loop SJMP $ to stop program safely."],
    program: `        ORG 0000H
; Lab 7: 8051 assembly - data transfer, arithmetic, logic
START:
        MOV A, #25H      ; A = 25H  (data transfer, immediate)
        MOV R0, #10H     ; R0 = 10H
        MOV 30H, A       ; Copy A to RAM address 30H
        MOV A, R0        ; A = R0 = 10H
        XCH A, R0        ; Exchange A and R0
        ; ---- Arithmetic ----
        MOV A, #25H
        ADD A, #10H      ; A = 25H + 10H = 35H
        MOV 31H, A       ; Store sum 35H
        SUBB A, #05H     ; A = 35H - 05H = 30H (carry was 0)
        MOV 32H, A       ; Store difference 30H
        INC A            ; A = 31H
        DEC A            ; A = 30H again
        MOV B, #04H
        MUL AB           ; A x B = 30H x 04H, low byte in A
        MOV 33H, A       ; Store low byte C0H
        MOV A, #64H      ; 100 decimal
        MOV B, #0AH      ; 10 decimal
        DIV AB           ; A = quotient 0AH, B = remainder 0
        MOV 34H, A       ; Store quotient
        ; ---- Logic ----
        MOV A, #0FH      ; A = 00001111
        ANL A, #33H      ; AND:  00000011 = 03H
        MOV 35H, A
        ORL A, #0F0H     ; OR :  11110011 = F3H
        MOV 36H, A
        XRL A, #0FFH     ; XOR: flip all bits = 0CH
        CPL A            ; Complement A = F3H
        RL A             ; Rotate left
        RR A             ; Rotate right (back to F3H)
        MOV 37H, A       ; Final store
HERE:   SJMP HERE        ; Stop here (infinite loop)
        END`,
    sampleInput: "No input. Assemble and run in 8051 simulator (Keil / EdSim51).",
    sampleOutput: "RAM: 30H=25H  31H=35H  32H=30H  33H=C0H\n     34H=0AH  35H=03H  36H=F3H  37H=F3H",
    explanation: ["A (accumulator) is main register for maths in 8051.", "MOV does not change flags. ADD/SUBB change carry flag.", "ANL masks bits, ORL sets bits, XRL toggles bits.", "# means immediate value. No # means address/register."],
  },
  "digital-circuits:8": {
    language: "8051 C (Keil) + Assembly idea",
    algorithm: ["Timer0 mode1: 16-bit timer. Load TH0, TL0 for delay.", "Without interrupt: poll TF0 flag till it becomes 1.", "With interrupt: TF0 calls ISR automatically (interrupt 1).", "Serial: Timer1 gives baud rate, SCON sets mode, TI flag.", "Send characters one by one, wait for TI each time."],
    program: `#include <reg51.h>
// Lab 8: 8051 Timer and Serial, with and without interrupt
// Crystal 11.0592 MHz. Timer tick = 1.085 us approx.
sbit LED = P1^0;
void timer0_isr(void) interrupt 1 {
    // Runs automatically when Timer0 overflows
    TH0 = 0x3C; TL0 = 0xB0;   // Reload for ~50 ms
    LED = ~LED;               // Toggle LED in interrupt
}
void delay_polling(void) {
    // WITHOUT interrupt: wait and watch TF0 flag
    TMOD = (TMOD & 0xF0) | 0x01; // Timer0 mode1, keep Timer1
    TH0 = 0x3C; TL0 = 0xB0;   // ~50 ms count value
    TR0 = 1;                  // Start timer
    while (TF0 == 0);         // Poll flag till overflow
    TR0 = 0; TF0 = 0;         // Stop and clear flag
}
void serial_init(void) {
    TMOD |= 0x20;             // Timer1 mode2 auto-reload
    TH1 = 0xFD;               // 9600 baud at 11.0592 MHz
    SCON = 0x50;              // Serial mode1, receiver ON
    TR1 = 1;                  // Start Timer1
}
void send_char(char c) {
    SBUF = c;                 // Put char in serial buffer
    while (TI == 0);          // Wait till sent
    TI = 0;                   // Clear transmit flag
}
void send_string(char *s) {
    while (*s) send_char(*s++);
}
void main(void) {
    int i;
    serial_init();
    send_string("Hello 8051\\r\\n");
    for (i = 0; i < 10; i++) {   // Polling method
        delay_polling();
        LED = ~LED;
    }
    // Interrupt method: CPU is free, ISR toggles LED
    TMOD = 0x21; TH0 = 0x3C; TL0 = 0xB0;
    ET0 = 1; EA = 1;          // Enable Timer0 + global interrupt
    TR0 = 1;
    while (1);                // Main does nothing, ISR works
}
// Assembly same idea: MOV TMOD,#01H / SETB TR0 / JNB TF0,$`,
    sampleInput: "No input. Run on 8051 board/simulator, serial terminal 9600 baud.",
    sampleOutput: "Serial terminal: Hello 8051\nLED on P1.0 toggles every ~50 ms (polling, then interrupt).",
    explanation: ["Polling wastes CPU time checking flag again and again.", "Interrupt frees CPU. ISR runs only when event happens.", "Timer1 mode2 auto-reload gives steady baud rate.", "SBUF is serial data register. TI=1 means byte sent."],
  },
  "digital-circuits:9": {
    language: "8051 C (Keil)",
    algorithm: ["7-segment: common cathode codes for digits 0 to 9.", "Send code to P0 to show digit on display.", "Matrix keypad 4x4: make one row low at a time.", "Read columns. Low column tells which key is pressed.", "Show pressed key number on 7-segment display."],
    program: `#include <reg51.h>
// Lab 9: 7-Segment display + 4x4 Matrix keyboard (8051)
// Display on P0 (common cathode), keypad rows P2.0-P2.3,
// columns P2.4-P2.7 with pull-up resistors.
unsigned char code seg[10] = {
    0x3F,0x06,0x5B,0x4F,0x66,   // 0 1 2 3 4
    0x6D,0x7D,0x07,0x7F,0x6F    // 5 6 7 8 9
};
unsigned char keymap[4][4] = {
    {1,2,3,10},{4,5,6,11},{7,8,9,12},{14,0,15,13}
};
void delay_ms(unsigned int ms) {
    unsigned int i, j;
    for (i = 0; i < ms; i++)
        for (j = 0; j < 120; j++);   // Rough 1 ms delay
}
int scan_keypad(void) {
    unsigned char row, col, cols;
    for (row = 0; row < 4; row++) {
        P2 = ~(1 << row);            // One row LOW, others HIGH
        delay_ms(1);
        cols = (P2 >> 4) & 0x0F;     // Read 4 column bits
        if (cols != 0x0F) {          // Some key pressed
            for (col = 0; col < 4; col++)
                if (!(cols & (1 << col)))
                    return keymap[row][col];
        }
    }
    return -1;                       // No key pressed
}
void main(void) {
    int key, digit;
    P0 = seg[0];                     // Show 0 at start
    while (1) {
        key = scan_keypad();
        if (key >= 0 && key <= 9) {
            digit = key;
            P0 = seg[digit];         // Show pressed digit
            delay_ms(200);           // Debounce delay
            while (scan_keypad() != -1);  // Wait key release
        }
    }
}
// Example: press key '5' -> row2 low, col2 low -> display 5.`,
    sampleInput: "Press keys 5, then 9, then 0 on 4x4 keypad.",
    sampleOutput: "7-segment shows 5, then 9, then 0.\n(Non-digit keys A-D, *, # are ignored in this program.)",
    explanation: ["Segment code bit 1 lights that segment (a to g, dp).", "Scanning saves pins: 8 pins read 16 keys.", "Debounce delay avoids one press counting many times.", "Same idea in calculator, lift panel, door lock keypad."],
  },
};
