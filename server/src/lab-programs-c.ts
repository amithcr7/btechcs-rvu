// Full lab programs (Part C): Linear Algebra 1-15 (Python + NumPy), plus
// Entrepreneurial Mindset 1-6, Engineering Explorations 1-8, Exploring Science 1-12,
// Constitution & Ethics 1-5 and Yoga & Wellbeing 1-9 (worked record / observation format).
// Written in very simple English for B.Tech Semester II students.
// Each entry: algorithm, full program or filled record, sample input/output, explanation.
export const LAB_PROGRAMS_C: Record<string, { language: string; algorithm: string[]; program: string; sampleInput: string; sampleOutput: string; explanation: string[] }> = {
  "linear-algebra:1": {
    language: "Python (NumPy)",
    algorithm: [
      "Write matrix A. Copy it to U; U will become row echelon form.",
      "For each column, find a non-zero pivot row below the finished rows.",
      "Swap that row up if needed. Pivot means first non-zero number in a row.",
      "Below the pivot, do: row = row - factor x pivot row, to make zeros.",
      "Count pivots. Number of pivots = rank of the matrix.",
      "Verify rank with np.linalg.matrix_rank(A).",
    ],
    program: `# Row echelon form: make zeros below each pivot (leading number).
import numpy as np
np.set_printoptions(precision=3, suppress=True)

# Given matrix A
A = np.array([[1., 2., 1.],
              [2., 5., 3.],
              [3., 7., 4.]])
U = A.copy()                 # U will become upper triangular
rows, cols = U.shape
pivot_cols = []              # columns where a pivot was found

for col in range(cols):
    pivot = None
    # Search for a non-zero entry at or below the current row
    for r in range(len(pivot_cols), rows):
        if abs(U[r, col]) > 1e-10:
            pivot = r
            break
    if pivot is None:
        continue             # no pivot in this column, go to next
    r = len(pivot_cols)      # row where this pivot must sit
    U[[r, pivot]] = U[[pivot, r]]        # swap rows if needed
    # Make zeros below the pivot
    for i in range(r + 1, rows):
        factor = U[i, col] / U[r, col]
        U[i] = U[i] - factor * U[r]      # row operation
    pivot_cols.append(col)

print("Original matrix A:")
print(A)
print("Row echelon form U:")
print(U)
print("Pivot columns (0-based):", pivot_cols)
print("Rank =", len(pivot_cols))
# Verification: NumPy rank must match the number of pivots
print("Verification: numpy rank =", np.linalg.matrix_rank(A))`,
    sampleInput: `A = [[1, 2, 1], [2, 5, 3], [3, 7, 4]]  (given in the program)`,
    sampleOutput: `Original matrix A:
[[1. 2. 1.]
 [2. 5. 3.]
 [3. 7. 4.]]
Row echelon form U:
[[1. 2. 1.]
 [0. 1. 1.]
 [0. 0. 0.]]
Pivot columns (0-based): [0, 1]
Rank = 2
Verification: numpy rank = 2`,
    explanation: [
      "Row echelon form means zeros below every pivot, like stairs going down.",
      "Row operations do not change the solution set or the rank.",
      "Here the last row becomes fully zero, so only 2 pivots exist and rank is 2.",
      "Rank tells how many rows are truly independent (not copies of others).",
    ],
  },
  "linear-algebra:2": {
    language: "Python (NumPy)",
    algorithm: [
      "Write equations as augmented matrix [A | b].",
      "For each pivot column: make pivot = 1 by dividing the row.",
      "Make all other entries in that column zero (above and below).",
      "At the end left side becomes identity matrix I.",
      "Right side is then the solution x, y, z directly.",
      "Verify by checking A x = b with NumPy.",
    ],
    program: `# Gauss-Jordan elimination: solve equations, left side becomes I.
import numpy as np
np.set_printoptions(precision=3, suppress=True)

# Equations: 2x + y - z = 8 ; -3x - y + 2z = -11 ; -2x + y + 2z = -3
A = np.array([[2., 1., -1.],
              [-3., -1., 2.],
              [-2., 1., 2.]])
b = np.array([8., -11., -3.])
M = np.hstack([A, b.reshape(-1, 1)])     # augmented matrix [A | b]
n = len(b)
print("Augmented matrix [A | b]:")
print(M)

for col in range(n):
    # Pick the biggest pivot in this column (safer for decimals)
    pivot = col + np.argmax(abs(M[col:, col]))
    M[[col, pivot]] = M[[pivot, col]]    # swap rows if needed
    M[col] = M[col] / M[col, col]        # make pivot equal to 1
    # Make every other entry in this column zero
    for r in range(n):
        if r != col and abs(M[r, col]) > 1e-12:
            M[r] = M[r] - M[r, col] * M[col]
    print(f"After column {col + 1}:")
    print(M)

x = M[:, n]                              # right side is the solution
print("Solution x, y, z =", x)
# Verification: put solution back, A x must equal b
print("Verification: A x =", A @ x, " and b =", b)
print("Verification passed:", np.allclose(A @ x, b))`,
    sampleInput: `2x + y - z = 8,  -3x - y + 2z = -11,  -2x + y + 2z = -3  (given in the program)`,
    sampleOutput: `Augmented matrix [A | b]:
[[  2.   1.  -1.   8.]
 [ -3.  -1.   2. -11.]
 [ -2.   1.   2.  -3.]]
After column 1:
[[ 1.     0.333 -0.667  3.667]
 [ 0.     0.333  0.333  0.667]
 [ 0.     1.667  0.667  4.333]]
After column 2:
[[ 1.   0.  -0.8  2.8]
 [ 0.   1.   0.4  2.6]
 [ 0.   0.   0.2 -0.2]]
After column 3:
[[ 1.  0.  0.  2.]
 [ 0.  1.  0.  3.]
 [ 0.  0.  1. -1.]]
Solution x, y, z = [ 2.  3. -1.]
Verification: A x = [  8. -11.  -3.]  and b = [  8. -11.  -3.]
Verification passed: True`,
    explanation: [
      "Gauss-Jordan goes one step more than Gauss elimination: zeros above pivots also.",
      "When the left side becomes identity I, the right side is the answer itself.",
      "Swapping in the biggest pivot keeps decimal errors small.",
      "Always verify: A times solution must give back the original b.",
    ],
  },
  "linear-algebra:3": {
    language: "Python (NumPy)",
    algorithm: [
      "Check determinant is not zero, so inverse exists.",
      "Inverse: use np.linalg.inv(A). Check A x A-inverse = I.",
      "LU: write A = L x U. L is lower triangular with 1s on diagonal.",
      "Doolittle method: fill U row by row, then L column by column.",
      "Print L and U.",
      "Verify L x U gives back A exactly.",
    ],
    program: `# Inverse and LU decomposition of a square matrix.
import numpy as np
np.set_printoptions(precision=3, suppress=True)

A = np.array([[2., 1., 1.],
              [4., 3., 3.],
              [8., 7., 9.]])
n = A.shape[0]
print("Matrix A:")
print(A)
print("Determinant =", round(np.linalg.det(A), 3), "(not zero, inverse exists)")

# --- Inverse ---
A_inv = np.linalg.inv(A)
print("Inverse of A:")
print(A_inv)
print("Verification: A x A-inverse =")
print(A @ A_inv)                         # must be identity matrix

# --- LU decomposition (Doolittle: L has 1s on diagonal) ---
L = np.eye(n)
U = np.zeros((n, n))
for i in range(n):
    # Row i of U: U[i,j] = A[i,j] - sum of L[i,k]*U[k,j]
    for j in range(i, n):
        U[i, j] = A[i, j] - L[i, :i] @ U[:i, j]
    # Column i of L below diagonal
    for j in range(i + 1, n):
        L[j, i] = (A[j, i] - L[j, :i] @ U[:i, i]) / U[i, i]

print("L (lower triangular):")
print(L)
print("U (upper triangular):")
print(U)
# Verification: L x U must give back A
print("Verification: L x U = A ?", np.allclose(L @ U, A))
print("Max error in L x U - A:", np.max(abs(L @ U - A)))`,
    sampleInput: `A = [[2, 1, 1], [4, 3, 3], [8, 7, 9]]  (given in the program)`,
    sampleOutput: `Matrix A:
[[2. 1. 1.]
 [4. 3. 3.]
 [8. 7. 9.]]
Determinant = 4.0 (not zero, inverse exists)
Inverse of A:
[[ 1.5 -0.5  0. ]
 [-3.   2.5 -0.5]
 [ 1.  -1.5  0.5]]
Verification: A x A-inverse =
[[1. 0. 0.]
 [0. 1. 0.]
 [0. 0. 1.]]
L (lower triangular):
[[1. 0. 0.]
 [2. 1. 0.]
 [4. 3. 1.]]
U (upper triangular):
[[2. 1. 1.]
 [0. 1. 1.]
 [0. 0. 2.]]
Verification: L x U = A ? True
Max error in L x U - A: 0.0`,
    explanation: [
      "Inverse is like reciprocal for matrices: A x A-inverse = I.",
      "LU splits A into a lower part L and an upper part U, easy to solve with.",
      "LU is useful when the same A is used with many different b values.",
      "Determinant zero would mean no inverse; here determinant is 4.",
    ],
  },
  "linear-algebra:4": {
    language: "Python (NumPy)",
    algorithm: [
      "Start with guess x = (0, 0, 0).",
      "Update x1 from equation 1, using latest values of x2, x3.",
      "Update x2 from equation 2, then x3 from equation 3. One round = one iteration.",
      "Repeat till change in every value is less than tolerance 1e-6.",
      "Print each iteration so convergence is visible.",
      "Verify final answer: A x must be close to b.",
    ],
    program: `# Gauss-Seidel method: solve equations by repeated improvement.
import numpy as np
np.set_printoptions(precision=6, suppress=True)

# Diagonally dominant system (big numbers on diagonal: method converges)
# 10x - y + 2z = 6 ; -x + 11y - z = 22 ; 2x - y + 10z = -10
A = np.array([[10., -1., 2.],
              [-1., 11., -1.],
              [2., -1., 10.]])
b = np.array([6., 22., -10.])
x = np.zeros(3)                          # first guess: all zero
tolerance = 1e-6

for iteration in range(1, 51):
    x_old = x.copy()
    for i in range(3):
        # Sum of A[i,j]*x[j] for j != i, using newest x values
        s = A[i] @ x - A[i, i] * x[i]
        x[i] = (b[i] - s) / A[i, i]     # solve equation i for x[i]
    print(f"Iteration {iteration}: x = {x}")
    if np.max(abs(x - x_old)) < tolerance:
        print("Converged in", iteration, "iterations")
        break

print("Final solution x, y, z =", x)
# Verification: A x must match b, and match direct solve
print("Verification: A x =", A @ x, " and b =", b)
print("Verification: direct solve =", np.linalg.solve(A, b))`,
    sampleInput: `10x - y + 2z = 6,  -x + 11y - z = 22,  2x - y + 10z = -10  (given in the program)`,
    sampleOutput: `Iteration 1: x = [ 0.6       2.054545 -0.914545]
Iteration 2: x = [ 0.988364  2.006711 -0.997002]
Iteration 3: x = [ 1.000071  2.000279 -0.999986]
Iteration 4: x = [ 1.000025  2.000004 -1.000005]
Iteration 5: x = [ 1.000001  2.       -1.      ]
Iteration 6: x = [ 1.  2. -1.]
Iteration 7: x = [ 1.  2. -1.]
Converged in 7 iterations
Final solution x, y, z = [ 1.  2. -1.]
Verification: A x = [  6.  22. -10.]  and b = [  6.  22. -10.]
Verification: direct solve = [ 1.  2. -1.]`,
    explanation: [
      "Gauss-Seidel is an iterative method: guess, improve, repeat till stable.",
      "It uses each new value immediately, so it is faster than Jacobi method.",
      "It converges safely when diagonal entries are big (diagonally dominant).",
      "Good for very large sparse systems where direct methods are slow.",
    ],
  },
  "linear-algebra:5": {
    language: "Python (NumPy)",
    algorithm: [
      "Put vectors as columns of a matrix V.",
      "Find rank of V. If rank = number of vectors, they are independent.",
      "For 3 vectors in 3D, also check determinant: non-zero means independent.",
      "Make w = 2*v1 + v2. Check rank of [v1, v2, w]: it drops, so dependent.",
      "Find coefficients that build w from v1 and v2 by solving a system.",
      "Verify by rebuilding w from the coefficients.",
    ],
    program: `# Linear independence: no vector is a combination of the others.
import numpy as np
np.set_printoptions(precision=3, suppress=True)

v1 = np.array([1., 2., 3.])
v2 = np.array([0., 1., 4.])
v3 = np.array([5., 6., 0.])
V = np.column_stack([v1, v2, v3])        # vectors as columns
print("Matrix V (columns are v1, v2, v3):")
print(V)
print("Rank of V =", np.linalg.matrix_rank(V), " Number of vectors = 3")
print("Determinant of V =", round(np.linalg.det(V), 3))
# Rank 3 and determinant not zero: v1, v2, v3 are independent.
# They form a basis: any 3D vector can be built from them.
# (For a plot, draw arrows from origin to v1, v2, v3 endpoints.)

# Now a dependent example: w is built from v1 and v2
w = 2 * v1 + v2
W = np.column_stack([v1, v2, w])
print("w = 2*v1 + v2 =", w)
print("Rank of [v1, v2, w] =", np.linalg.matrix_rank(W), "(less than 3: dependent)")

# Find coefficients c1, c2 with c1*v1 + c2*v2 = w (least squares)
coeff, *_ = np.linalg.lstsq(np.column_stack([v1, v2]), w, rcond=None)
print("Coefficients for w:", coeff)
# Verification: rebuild w and compare
print("Verification: c1*v1 + c2*v2 =", coeff[0] * v1 + coeff[1] * v2)
print("Verification passed:", np.allclose(coeff[0] * v1 + coeff[1] * v2, w))`,
    sampleInput: `v1 = (1,2,3), v2 = (0,1,4), v3 = (5,6,0), w = 2*v1 + v2  (given in the program)`,
    sampleOutput: `Matrix V (columns are v1, v2, v3):
[[1. 0. 5.]
 [2. 1. 6.]
 [3. 4. 0.]]
Rank of V = 3  Number of vectors = 3
Determinant of V = 1.0
w = 2*v1 + v2 = [ 2.  5. 10.]
Rank of [v1, v2, w] = 2 (less than 3: dependent)
Coefficients for w: [2. 1.]
Verification: c1*v1 + c2*v2 = [ 2.  5. 10.]
Verification passed: True`,
    explanation: [
      "Independent means no vector can be made from the others; each adds a new direction.",
      "Rank test is the fastest check: rank equal to number of vectors means independent.",
      "w is dependent because w = 2*v1 + v2 exactly, so rank falls from 3 to 2.",
      "Independent vectors that also span the space are called a basis.",
    ],
  },
  "linear-algebra:6": {
    language: "Python (NumPy)",
    algorithm: [
      "Take matrix A with n columns. Domain dimension is n.",
      "Rank = number of independent columns, from np.linalg.matrix_rank.",
      "Use SVD: rows of Vt after the rank give null-space (kernel) basis.",
      "Nullity = number of kernel basis vectors = n - rank.",
      "Check rank + nullity = n. This is the rank-nullity theorem.",
      "Verify A times each kernel basis vector gives zero vector.",
    ],
    program: `# Rank-nullity theorem: rank + nullity = number of columns.
import numpy as np
np.set_printoptions(precision=3, suppress=True)

# A maps 4D input to 3D output (3 rows, 4 columns)
A = np.array([[1., 2., 3., 4.],
              [2., 4., 6., 8.],          # row 2 = 2 x row 1 (dependent)
              [1., 1., 1., 1.]])
n = A.shape[1]
rank = np.linalg.matrix_rank(A)
print("Matrix A:")
print(A)
print("Number of columns n =", n)
print("Rank =", rank)

# SVD gives an orthonormal basis; last rows of Vt span the kernel
U, S, Vt = np.linalg.svd(A)
print("Singular values:", S)
kernel_basis = Vt[rank:].T               # columns = kernel basis vectors
nullity = kernel_basis.shape[1]
print("Kernel basis (each column is one basis vector):")
print(kernel_basis)
print("Nullity =", nullity)
print("Rank + Nullity =", rank, "+", nullity, "=", rank + nullity)
# Verification 1: theorem says the sum must equal n
print("Verification: rank + nullity = n ?", rank + nullity == n)
# Verification 2: A must send every kernel vector to zero
print("Verification: A x kernel_basis =")
print(A @ kernel_basis)`,
    sampleInput: `A = [[1,2,3,4], [2,4,6,8], [1,1,1,1]]  (given in the program)`,
    sampleOutput: `Matrix A:
[[1. 2. 3. 4.]
 [2. 4. 6. 8.]
 [1. 1. 1. 1.]]
Number of columns n = 4
Rank = 2
Singular values: [12.383  0.808  0.   ]
Kernel basis (each column is one basis vector):
[[ 0.534 -0.12 ]
 [-0.623  0.559]
 [-0.357 -0.757]
 [ 0.446  0.318]]
Nullity = 2
Rank + Nullity = 2 + 2 = 4
Verification: rank + nullity = n ? True
Verification: A x kernel_basis =
[[ 0.  0.]
 [ 0.  0.]
 [-0.  0.]]`,
    explanation: [
      "Rank is the dimension of the output (image); nullity is dimension of kernel.",
      "Kernel means all inputs x with A x = 0. Those directions are 'lost'.",
      "Theorem: nothing is lost from counting - rank + nullity = total columns.",
      "Here rank 2 + nullity 2 = 4 columns, so theorem is verified.",
    ],
  },
  "linear-algebra:7": {
    language: "Python (NumPy)",
    algorithm: [
      "Image (range) = all possible outputs A x. Kernel = inputs with A x = 0.",
      "Use SVD of A. First 'rank' columns of U form a basis of the image.",
      "Rows of Vt after the rank form a basis of the kernel.",
      "Take b = A x for a known x, so b is surely inside the image.",
      "Project b on image basis; leftover (residual) must be zero.",
      "Verify A x kernel basis = 0 and residual is zero.",
    ],
    program: `# Image (range) and kernel of a linear map given by matrix A.
import numpy as np
np.set_printoptions(precision=3, suppress=True)

A = np.array([[1., 2., 3.],
              [2., 4., 6.],              # row 2 = 2 x row 1
              [1., 0., 1.]])
rank = np.linalg.matrix_rank(A)
print("Matrix A:")
print(A)
print("Rank =", rank, " so image dimension =", rank)
print("Kernel dimension =", A.shape[1] - rank)

# SVD: U columns span output space, Vt rows span input space
U, S, Vt = np.linalg.svd(A)
image_basis = U[:, :rank]                # basis of image (range)
kernel_basis = Vt[rank:].T               # basis of kernel
print("Image basis (columns):")
print(image_basis)
print("Kernel basis (columns):")
print(kernel_basis)

# A vector inside the image: b = A x for x = (1, 1, 1)
x = np.array([1., 1., 1.])
b = A @ x
coeff = image_basis.T @ b                # coordinates of b in image basis
residual = b - image_basis @ coeff       # part of b outside image
print("b = A x =", b, " Residual outside image =", residual)
# Verification: kernel goes to zero, b has no part outside image
print("Verification: A x kernel_basis =")
print(A @ kernel_basis)
print("Verification: b is in image ?", np.allclose(residual, 0))`,
    sampleInput: `A = [[1,2,3], [2,4,6], [1,0,1]], x = (1,1,1)  (given in the program)`,
    sampleOutput: `Matrix A:
[[1. 2. 3.]
 [2. 4. 6.]
 [1. 0. 1.]]
Rank = 2  so image dimension = 2
Kernel dimension = 1
Image basis (columns):
[[-0.444 -0.057]
 [-0.887 -0.115]
 [-0.128  0.992]]
Kernel basis (columns):
[[-0.577]
 [-0.577]
 [ 0.577]]
b = A x = [ 6. 12.  2.]  Residual outside image = [-0. -0. -0.]
Verification: A x kernel_basis =
[[0.]
 [0.]
 [0.]]
Verification: b is in image ? True`,
    explanation: [
      "Image/range is the set of all outputs; its dimension equals rank.",
      "Kernel is the set of inputs sent to zero; here dimension is 1.",
      "SVD gives clean orthonormal bases for both spaces at once.",
      "A vector is in the image exactly when its residual outside image is zero.",
    ],
  },
  "linear-algebra:8": {
    language: "Python (NumPy)",
    algorithm: [
      "Linear transformation T is given by matrix A: T(x) = A x.",
      "Check determinant is not zero; only then inverse transformation exists.",
      "Inverse matrix A-inverse gives the reverse transformation.",
      "Apply T to a sample point x to get y.",
      "Apply inverse to y; we must get back the same x.",
      "Verify A x A-inverse = I and recovered point equals x.",
    ],
    program: `# Inverse of a linear transformation: undo the transformation.
import numpy as np
np.set_printoptions(precision=3, suppress=True)

# Transformation T(x) = A x, where A stretches and mixes coordinates
A = np.array([[2., 1.],
              [1., 3.]])
print("Transformation matrix A:")
print(A)
det = np.linalg.det(A)
print("Determinant =", round(det, 3), "(not zero, so inverse exists)")

A_inv = np.linalg.inv(A)                 # matrix of inverse transformation
print("Inverse transformation matrix:")
print(A_inv)

x = np.array([4., 5.])                   # original point
y = A @ x                                # apply transformation T
x_back = A_inv @ y                       # apply inverse transformation
print("Original point x =", x)
print("After T: y = A x =", y)
print("After inverse: x_back =", x_back)

# Verification 1: recovered point must equal original point
print("Verification: x_back = x ?", np.allclose(x_back, x))
# Verification 2: A followed by inverse = identity (do nothing)
print("Verification: A-inverse x A =")
print(A_inv @ A)`,
    sampleInput: `A = [[2, 1], [1, 3]], x = (4, 5)  (given in the program)`,
    sampleOutput: `Transformation matrix A:
[[2. 1.]
 [1. 3.]]
Determinant = 5.0 (not zero, so inverse exists)
Inverse transformation matrix:
[[ 0.6 -0.2]
 [-0.2  0.4]]
Original point x = [4. 5.]
After T: y = A x = [13. 19.]
After inverse: x_back = [4. 5.]
Verification: x_back = x ? True
Verification: A-inverse x A =
[[ 1. -0.]
 [ 0.  1.]]`,
    explanation: [
      "A linear transformation is fully described by its matrix.",
      "Inverse transformation undoes it, like reverse gear.",
      "It exists only when determinant is not zero (no direction is crushed to zero).",
      "Here (4,5) goes to (13,19) and the inverse brings it back to (4,5).",
    ],
  },
  "linear-algebra:9": {
    language: "Python (NumPy)",
    algorithm: [
      "Find eigenvalues and eigenvectors with np.linalg.eig.",
      "Put eigenvectors as columns of P; eigenvalues on diagonal of D.",
      "Check A P = P D: each column says A v = lambda v.",
      "Rebuild A as P D P-inverse.",
      "Print P, D and rebuilt matrix.",
      "Verify rebuilt matrix equals original A.",
    ],
    program: `# Diagonalization: write A = P D P-inverse, D is diagonal.
import numpy as np
np.set_printoptions(precision=3, suppress=True)

A = np.array([[4., 1.],
              [2., 3.]])
print("Matrix A:")
print(A)

# Eigenvalues lambda and eigenvectors v satisfy A v = lambda v
values, P = np.linalg.eig(A)             # columns of P are eigenvectors
D = np.diag(values)                      # eigenvalues on diagonal
print("Eigenvalues:", values)
print("P (eigenvectors as columns):")
print(P)
print("D (diagonal matrix):")
print(D)

# Each column check: A P must equal P D
print("A P =")
print(A @ P)
print("P D =")
print(P @ D)

# Rebuild A from P, D and inverse of P
A_rebuilt = P @ D @ np.linalg.inv(P)
print("Rebuilt P D P-inverse:")
print(A_rebuilt)
# Verification: rebuilt matrix must equal original A
print("Verification: A P = P D ?", np.allclose(A @ P, P @ D))
print("Verification: rebuilt = A ?", np.allclose(A_rebuilt, A))`,
    sampleInput: `A = [[4, 1], [2, 3]]  (given in the program)`,
    sampleOutput: `Matrix A:
[[4. 1.]
 [2. 3.]]
Eigenvalues: [5. 2.]
P (eigenvectors as columns):
[[ 0.707 -0.447]
 [ 0.707  0.894]]
D (diagonal matrix):
[[5. 0.]
 [0. 2.]]
A P =
[[ 3.536 -0.894]
 [ 3.536  1.789]]
P D =
[[ 3.536 -0.894]
 [ 3.536  1.789]]
Rebuilt P D P-inverse:
[[4. 1.]
 [2. 3.]]
Verification: A P = P D ? True
Verification: rebuilt = A ? True`,
    explanation: [
      "Diagonalization works in eigenvector directions, where A only stretches.",
      "Eigenvalues here are 5 and 2: stretch factors along the two eigenvectors.",
      "P changes coordinates to eigenvector basis, D does easy stretching.",
      "This makes powers like A^10 easy: only diagonal entries are powered.",
    ],
  },
  "linear-algebra:10": {
    language: "Python (NumPy)",
    algorithm: [
      "Subspace W is spanned by columns of A. Given vector b.",
      "Projection p is the closest point to b inside W.",
      "Solve normal equations A-transpose A c = A-transpose b for coefficients c.",
      "Projection p = A c. Perpendicular part is b - p.",
      "So b = p + (b - p): part inside W plus part perpendicular to W.",
      "Verify perpendicular part has dot product 0 with each basis vector.",
    ],
    program: `# Orthogonal projection: closest point in a subspace, plus remainder.
import numpy as np
np.set_printoptions(precision=3, suppress=True)

# Subspace W spanned by a1 = (1,0,1) and a2 = (0,1,1)
A = np.array([[1., 0.],
              [0., 1.],
              [1., 1.]])
b = np.array([2., 3., 4.])               # vector to project
print("Basis of W (columns of A):")
print(A)
print("Vector b =", b)

# Normal equations: A^T A c = A^T b  (T means transpose)
c = np.linalg.solve(A.T @ A, A.T @ b)    # coefficients in basis
p = A @ c                                # projection of b on W
perp = b - p                             # part perpendicular to W
print("Coefficients c =", c)
print("Projection p = A c =", p)
print("Perpendicular part b - p =", perp)
print("Decomposition: b = p + perp =", p, "+", perp)
print("Distance from b to W =", round(np.linalg.norm(perp), 4))

# Verification: perp must be perpendicular to both basis vectors
print("Verification: perp dot a1 =", round(perp @ A[:, 0], 10))
print("Verification: perp dot a2 =", round(perp @ A[:, 1], 10))
print("Verification: p + perp = b ?", np.allclose(p + perp, b))`,
    sampleInput: `a1 = (1,0,1), a2 = (0,1,1), b = (2,3,4)  (given in the program)`,
    sampleOutput: `Basis of W (columns of A):
[[1. 0.]
 [0. 1.]
 [1. 1.]]
Vector b = [2. 3. 4.]
Coefficients c = [1.667 2.667]
Projection p = A c = [1.667 2.667 4.333]
Perpendicular part b - p = [ 0.333  0.333 -0.333]
Decomposition: b = p + perp = [1.667 2.667 4.333] + [ 0.333  0.333 -0.333]
Distance from b to W = 0.5774
Verification: perp dot a1 = 0.0
Verification: perp dot a2 = 0.0
Verification: p + perp = b ? True`,
    explanation: [
      "Projection is the shadow of b on the subspace W; it is the closest point in W.",
      "The leftover part b - p is perpendicular to every vector in W.",
      "Normal equations A^T A c = A^T b come from that perpendicular condition.",
      "This same idea is the base of least squares fitting.",
    ],
  },
  "linear-algebra:11": {
    language: "Python (NumPy)",
    algorithm: [
      "Start with independent vectors v1, v2, v3.",
      "u1 = v1. Normalize: q1 = u1 / length of u1.",
      "For v2: subtract its projection on q1, then normalize to get q2.",
      "For v3: subtract projections on q1 and q2, then normalize to get q3.",
      "Q has q1, q2, q3 as columns: orthonormal set (length 1, mutually perpendicular).",
      "Verify Q-transpose Q = I and Q R rebuilds original vectors.",
    ],
    program: `# Gram-Schmidt: turn independent vectors into orthonormal vectors.
import numpy as np
np.set_printoptions(precision=3, suppress=True)

V = np.array([[1., 1., 0.],               # columns are v1, v2, v3
              [1., 0., 1.],
              [0., 1., 1.]])
print("Original vectors (columns of V):")
print(V)

Q = np.zeros_like(V)
for j in range(V.shape[1]):
    u = V[:, j].copy()
    # Subtract projections on all previous q vectors
    for i in range(j):
        u = u - (Q[:, i] @ V[:, j]) * Q[:, i]
    Q[:, j] = u / np.linalg.norm(u)      # normalize to length 1
    print(f"q{j + 1} =", Q[:, j])

print("Q (orthonormal columns):")
print(Q)
print("Lengths of q columns:", np.linalg.norm(Q, axis=0))

# R holds the projection coefficients; V should equal Q R
R = Q.T @ V
print("R = Q-transpose V:")
print(R)
# Verification: Q^T Q = I means orthonormal; Q R must rebuild V
print("Verification: Q-transpose Q =")
print(Q.T @ Q)
print("Verification: Q R = V ?", np.allclose(Q @ R, V))`,
    sampleInput: `v1 = (1,1,0), v2 = (1,0,1), v3 = (0,1,1) as columns  (given in the program)`,
    sampleOutput: `Original vectors (columns of V):
[[1. 1. 0.]
 [1. 0. 1.]
 [0. 1. 1.]]
q1 = [0.707 0.707 0.   ]
q2 = [ 0.408 -0.408  0.816]
q3 = [-0.577  0.577  0.577]
Q (orthonormal columns):
[[ 0.707  0.408 -0.577]
 [ 0.707 -0.408  0.577]
 [ 0.     0.816  0.577]]
Lengths of q columns: [1. 1. 1.]
R = Q-transpose V:
[[ 1.414  0.707  0.707]
 [ 0.     1.225  0.408]
 [ 0.    -0.     1.155]]
Verification: Q-transpose Q =
[[ 1.  0.  0.]
 [ 0.  1. -0.]
 [ 0. -0.  1.]]
Verification: Q R = V ? True`,
    explanation: [
      "Gram-Schmidt removes from each vector the part along previous vectors.",
      "What remains is perpendicular to all previous ones; then make length 1.",
      "Orthonormal bases make projections and coordinates very easy.",
      "The coefficients collected during the process form matrix R in QR.",
    ],
  },
  "linear-algebra:12": {
    language: "Python (NumPy)",
    algorithm: [
      "Take matrix A (tall matrix is fine).",
      "Use np.linalg.qr: A = Q R.",
      "Q has orthonormal columns; R is upper triangular.",
      "Use QR to solve least squares: R x = Q-transpose b.",
      "Print Q, R and solution x.",
      "Verify Q R = A and Q-transpose Q = I.",
    ],
    program: `# QR decomposition: A = Q R, Q orthonormal, R upper triangular.
import numpy as np
np.set_printoptions(precision=3, suppress=True)

A = np.array([[1., 1.],
              [1., -1.],
              [1., 0.]])
b = np.array([3., 1., 2.])
print("Matrix A:")
print(A)

Q, R = np.linalg.qr(A)                   # reduced QR decomposition
print("Q (orthonormal columns):")
print(Q)
print("R (upper triangular):")
print(R)
print("Q R =")
print(Q @ R)

# Solve least squares A x = b using QR: R x = Q^T b
x = np.linalg.solve(R, Q.T @ b)
print("Least squares solution x =", x)
print("A x =", A @ x, " b =", b, " residual =", b - A @ x)

# Verification: Q R rebuilds A, and Q columns are orthonormal
print("Verification: Q R = A ?", np.allclose(Q @ R, A))
print("Verification: Q-transpose Q =")
print(Q.T @ Q)`,
    sampleInput: `A = [[1,1], [1,-1], [1,0]], b = (3,1,2)  (given in the program)`,
    sampleOutput: `Matrix A:
[[ 1.  1.]
 [ 1. -1.]
 [ 1.  0.]]
Q (orthonormal columns):
[[-0.577  0.707]
 [-0.577 -0.707]
 [-0.577  0.   ]]
R (upper triangular):
[[-1.732  0.   ]
 [ 0.     1.414]]
Q R =
[[ 1.  1.]
 [ 1. -1.]
 [ 1.  0.]]
Least squares solution x = [2. 1.]
A x = [3. 1. 2.]  b = [3. 1. 2.]  residual = [0. 0. 0.]
Verification: Q R = A ? True
Verification: Q-transpose Q =
[[1. 0.]
 [0. 1.]]`,
    explanation: [
      "QR is Gram-Schmidt written as a matrix factorization A = Q R.",
      "Q is orthonormal, so Q-transpose works like an inverse for Q.",
      "QR solves least squares in a stable way, better than normal equations.",
      "R being upper triangular makes back substitution easy.",
    ],
  },
  "linear-algebra:13": {
    language: "Python (NumPy)",
    algorithm: [
      "Quadratic form Q(x) = x-transpose A x, with A symmetric.",
      "Write the form in x, y: diagonal terms are squares, off-diagonal gives xy term.",
      "Find eigenvalues of A. All positive means positive definite.",
      "Check leading principal minors: both positive also proves it.",
      "Test Q(x) for a few non-zero vectors: value must be positive.",
      "Verify x-transpose A x matches the expanded formula.",
    ],
    program: `# Quadratic forms: Q(x) = x^T A x with symmetric matrix A.
import numpy as np
np.set_printoptions(precision=3, suppress=True)

# Q(x, y) = 5x^2 + 4xy + 2y^2  (off-diagonal 2 gives 2*2xy = 4xy)
A = np.array([[5., 2.],
              [2., 2.]])
print("Symmetric matrix A:")
print(A)
print("A is symmetric ?", np.allclose(A, A.T))

# Eigenvalues decide the type (nature) of the quadratic form
values, vectors = np.linalg.eig(A)
print("Eigenvalues:", values)
if np.all(values > 0):
    print("All eigenvalues positive: POSITIVE DEFINITE")
elif np.all(values < 0):
    print("All eigenvalues negative: NEGATIVE DEFINITE")
else:
    print("Mixed signs: INDEFINITE (saddle shape)")

# Leading principal minors test
print("Minor 1 =", A[0, 0], " Minor 2 = det(A) =", np.linalg.det(A))

# Test Q(x) on sample non-zero vectors: must stay positive
for x in [np.array([1., 0.]), np.array([0., 1.]), np.array([1., -1.])]:
    print("x =", x, " Q(x) = x^T A x =", x @ A @ x)

# Verification: matrix form must match expanded formula 5x^2+4xy+2y^2
x = np.array([2., 3.])
formula = 5 * x[0]**2 + 4 * x[0] * x[1] + 2 * x[1]**2
print("Verification: x^T A x =", x @ A @ x, " formula =", formula)
print("Verification passed:", np.allclose(x @ A @ x, formula))`,
    sampleInput: `Q(x,y) = 5x^2 + 4xy + 2y^2, so A = [[5,2],[2,2]]  (given in the program)`,
    sampleOutput: `Symmetric matrix A:
[[5. 2.]
 [2. 2.]]
A is symmetric ? True
Eigenvalues: [6. 1.]
All eigenvalues positive: POSITIVE DEFINITE
Minor 1 = 5.0  Minor 2 = det(A) = 6.0
x = [1. 0.]  Q(x) = x^T A x = 5.0
x = [0. 1.]  Q(x) = x^T A x = 2.0
x = [ 1. -1.]  Q(x) = x^T A x = 3.0
Verification: x^T A x = 62.0  formula = 62.0
Verification passed: True`,
    explanation: [
      "Quadratic form is a homogeneous degree-2 expression like 5x^2 + 4xy + 2y^2.",
      "Symmetric matrix A stores it; off-diagonal entry is half the xy coefficient.",
      "Eigenvalues 6 and 1 are both positive, so the form is positive definite.",
      "Positive definite means Q(x) > 0 for every non-zero x; graph is a bowl.",
    ],
  },
  "linear-algebra:14": {
    language: "Python (NumPy)",
    algorithm: [
      "Data points (x, y). Fit line y = m x + c: unknowns are m and c.",
      "Build matrix A with rows [x, 1]; equation is A [m, c] = y.",
      "No exact solution, so solve least squares with np.linalg.lstsq.",
      "Predicted y = A [m, c]. Residual = actual y - predicted y.",
      "Sum of squared residuals is minimum possible.",
      "Verify A-transpose residual = 0 (residual perpendicular to columns).",
    ],
    program: `# Least squares: best-fit line through data points.
import numpy as np
np.set_printoptions(precision=3, suppress=True)

# Data: hours studied (x) and marks scored (y)
x_data = np.array([0., 1., 2., 3., 4.])
y_data = np.array([1., 3., 4., 6., 8.])
print("x (hours):", x_data)
print("y (marks):", y_data)

# Model y = m x + c  ->  rows of A are [x, 1], unknowns are [m, c]
A = np.column_stack([x_data, np.ones_like(x_data)])
coeff, residuals, rank, sv = np.linalg.lstsq(A, y_data, rcond=None)
m, c = coeff
print(f"Best-fit line: y = {m:.3f} x + {c:.3f}")

y_pred = A @ coeff                       # predicted marks
residual = y_data - y_pred               # error at each point
print("Predicted y:", y_pred)
print("Residuals (y - predicted):", residual)
print("Sum of squared residuals =", round(np.sum(residual**2), 4))
print("Prediction for x = 5 hours: y =", round(m * 5 + c, 3))

# Verification: residual must be perpendicular to columns of A
print("Verification: A-transpose x residual =", A.T @ residual)
print("Verification passed:", np.allclose(A.T @ residual, 0, atol=1e-10))`,
    sampleInput: `x = [0,1,2,3,4] hours, y = [1,3,4,6,8] marks  (given in the program)`,
    sampleOutput: `x (hours): [0. 1. 2. 3. 4.]
y (marks): [1. 3. 4. 6. 8.]
Best-fit line: y = 1.700 x + 1.000
Predicted y: [1.  2.7 4.4 6.1 7.8]
Residuals (y - predicted): [ 0.   0.3 -0.4 -0.1  0.2]
Sum of squared residuals = 0.3
Prediction for x = 5 hours: y = 9.5
Verification: A-transpose x residual = [0. 0.]
Verification passed: True`,
    explanation: [
      "Least squares chooses the line with smallest total squared error.",
      "Best line here is y = 1.7x + 1: each extra hour adds about 1.7 marks.",
      "Residuals are not zero because points do not lie exactly on one line.",
      "Condition A^T residual = 0 is the normal-equation condition for best fit.",
    ],
  },
  "linear-algebra:15": {
    language: "Python (NumPy)",
    algorithm: [
      "Take matrix A. Use np.linalg.svd to get U, singular values S, Vt.",
      "A = U x diag(S) x Vt. Singular values are sorted big to small.",
      "Rank = number of non-zero singular values.",
      "Rebuild A from U, S, Vt and compare.",
      "Rank-1 approximation keeps only biggest singular value; find its error.",
      "Verify reconstruction error is almost zero.",
    ],
    program: `# Singular Value Decomposition (SVD): A = U Sigma Vt.
import numpy as np
np.set_printoptions(precision=3, suppress=True)

A = np.array([[1., 2.],
              [3., 4.],
              [5., 6.]])
print("Matrix A (3 x 2):")
print(A)

U, S, Vt = np.linalg.svd(A, full_matrices=False)
print("U (orthonormal columns):")
print(U)
print("Singular values S:", S)
print("Vt (orthonormal rows):")
print(Vt)
print("Rank = number of non-zero singular values =", np.sum(S > 1e-10))

# Rebuild A: U x diag(S) x Vt
A_rebuilt = U @ np.diag(S) @ Vt
print("Rebuilt U Sigma Vt:")
print(A_rebuilt)

# Rank-1 approximation: keep only the biggest singular value
A_rank1 = S[0] * np.outer(U[:, 0], Vt[0])
print("Rank-1 approximation:")
print(A_rank1)
print("Rank-1 error (Frobenius norm):", round(np.linalg.norm(A - A_rank1), 4))

# Verification: full reconstruction must match A almost exactly
print("Verification: max error in rebuilt - A:", np.max(abs(A_rebuilt - A)))
print("Verification passed:", np.allclose(A_rebuilt, A))`,
    sampleInput: `A = [[1,2], [3,4], [5,6]]  (given in the program)`,
    sampleOutput: `Matrix A (3 x 2):
[[1. 2.]
 [3. 4.]
 [5. 6.]]
U (orthonormal columns):
[[-0.23   0.883]
 [-0.525  0.241]
 [-0.82  -0.402]]
Singular values S: [9.526 0.514]
Vt (orthonormal rows):
[[-0.62  -0.785]
 [-0.785  0.62 ]]
Rank = number of non-zero singular values = 2
Rebuilt U Sigma Vt:
[[1. 2.]
 [3. 4.]
 [5. 6.]]
Rank-1 approximation:
[[1.357 1.718]
 [3.097 3.923]
 [4.838 6.128]]
Rank-1 error (Frobenius norm): 0.5143
Verification: max error in rebuilt - A: 8.881784197001252e-16
Verification passed: True`,
    explanation: [
      "SVD works for any matrix shape, not only square matrices.",
      "Singular values show importance of each direction, biggest first.",
      "Keeping only top singular values compresses data: used in image compression.",
      "Second singular value is small, so rank-1 approximation is already close.",
    ],
  },
  "entrepreneurial-mindset:1": {
    language: "Worked record / observation format",
    algorithm: [
      "Rate yourself 1-5 on 6 traits with one evidence line for each.",
      "Find average; mark 2 strongest and 2 weakest traits.",
      "Map one mentor to each weak trait with meeting frequency.",
      "Fix one small practice task per weak trait for 4 weeks.",
      "Re-rate after 4 weeks and record improvement.",
    ],
    program: `WORKED RECORD - Entrepreneurial trait analysis and mentor mapping
Aim: Find my strong and weak entrepreneurial traits and map a mentor for each weak trait.
Given / sample data: Self-rating 1-5 (sample): creativity 4, risk-taking 2, communication 3, finance 2, persistence 5, networking 3.
Setup / materials: Trait sheet, one faculty mentor list, one senior/startup mentor contact.

Observation table / canvas / readings:
  Trait            | Score /5 | Evidence (sample)
  Creativity       | 4        | Built 2 small app ideas in hackathon
  Risk-taking      | 2        | Avoids pitching in public
  Communication    | 3        | Clear in writing, nervous on stage
  Finance basics   | 2        | Cannot yet read a profit sheet
  Persistence      | 5        | Finished 30-day coding challenge
  Networking       | 3        | Knows 5 seniors, no industry contact
  Mentor map: Finance -> accounts faculty; Pitching -> E-cell senior;
              Networking -> alumni founder (monthly 30 min call)

Calculation / steps:
  1. Average score = (4+2+3+2+5+3)/6 = 19/6 = 3.17 out of 5.
  2. Strong traits: persistence (5), creativity (4) - use them as base.
  3. Weak traits: risk-taking (2), finance (2) - first improvement targets.
  4. For each weak trait, fix one mentor, one meeting date, one small task.
  5. Review after 4 weeks: re-rate traits and compare scores.
Result: Trait average 3.17/5. Mentor map ready for finance, pitching and networking.
Conclusion: Traits can be improved with practice and right mentors; they are not fixed by birth.
Reflection / precaution: Be honest in self-rating; take one friend's rating also to avoid bias.`,
    sampleInput: `Self-rating 1-5 (sample): creativity 4, risk-taking 2, communication 3, finance 2, persistence 5, networking 3.`,
    sampleOutput: `Trait average 3.17/5. Mentor map ready for finance, pitching and networking.`,
    explanation: [
      "Entrepreneurial traits like persistence and creativity help start a venture.",
      "Evidence lines stop self-rating from becoming only guesswork.",
      "Mentor mapping means right guide for right weakness, not one mentor for all.",
      "Small weekly tasks convert a weak trait into a habit.",
    ],
  },
  "entrepreneurial-mindset:2": {
    language: "Worked record / observation format",
    algorithm: [
      "Write idea and customer in one line each.",
      "Ask AI for first BMC draft with 9 blocks.",
      "Check each block against real life; delete wrong points.",
      "Validate with 5 customers and one partner (canteen).",
      "Add simple revenue and cost numbers; present BMC in 2 minutes.",
    ],
    program: `WORKED RECORD - Individual BMC with AI assistance
Aim: Prepare a one-page Business Model Canvas (BMC) for my idea using AI help, then correct it myself.
Given / sample data: Idea (sample): Campus Tiffin Preorder - students pre-order lunch, canteen cooks exact quantity, less waste.
Setup / materials: BMC 9-block sheet, AI tool for first draft, talk with 5 students and canteen manager.

Observation table / canvas / readings:
  1 Customer segments : hostel + day-scholar students, busy faculty
  2 Value proposition : fresh lunch ready on time, no queue, less food waste
  3 Channels          : WhatsApp bot + college app page, canteen counter
  4 Customer relation : pre-order reminder, feedback after meal
  5 Revenue streams   : Rs.5 service fee per order, monthly plan Rs.99
  6 Key resources     : canteen kitchen, app, delivery volunteers
  7 Key activities    : menu planning, order cut-off 10 AM, packing
  8 Key partners      : canteen contractor, payment gateway, college admin
  9 Cost structure    : app cost, packing boxes, volunteer stipend

Calculation / steps:
  1. AI gave first draft of 9 blocks in 2 minutes; I checked every block.
  2. Removed AI suggestion 'cloud kitchen' - not possible in campus, kept canteen.
  3. Survey check: 5 students, 4 said they will pre-order if price is same.
  4. Revenue check: 200 orders/day x Rs.5 = Rs.1,000/day service income.
  5. Cost check: packing Rs.3/order x 200 = Rs.600/day; margin still positive.
Result: Complete 9-block BMC ready; expected service income Rs.1,000/day at 200 orders.
Conclusion: AI speeds up drafting, but customer talk and numbers must be verified by us.
Reflection / precaution: Do not copy AI text blindly; remove points that do not fit real campus life.`,
    sampleInput: `Idea (sample): Campus Tiffin Preorder - students pre-order lunch, canteen cooks exact quantity, less waste.`,
    sampleOutput: `Complete 9-block BMC ready; expected service income Rs.1,000/day at 200 orders.`,
    explanation: [
      "BMC shows full business on one page: customer, value, money, costs.",
      "Value proposition is the main promise: on-time lunch, no queue.",
      "Revenue and cost blocks must balance, else idea cannot survive.",
      "AI is a drafting helper; final decisions stay with the student.",
    ],
  },
  "entrepreneurial-mindset:3": {
    language: "Worked record / observation format",
    algorithm: [
      "Note price, cost, CAC and repeat orders for each case.",
      "Calculate margin per order and margin percentage.",
      "Calculate lifetime margin = margin x repeat orders.",
      "Calculate LTV/CAC ratio for both cases.",
      "Decide winner with numbers and write one risk for each case.",
    ],
    program: `WORKED RECORD - Numerical evaluation of case studies
Aim: Compare two startup cases using numbers, not only stories.
Given / sample data: Case A (sample): price Rs.499, cost Rs.320, CAC Rs.180, repeat orders 3. Case B: price Rs.299, cost Rs.210, CAC Rs.60, repeat orders 5.
Setup / materials: Case study sheets, calculator, comparison table.

Observation table / canvas / readings:
  Metric              | Case A      | Case B
  Price per order     | Rs.499      | Rs.299
  Cost per order      | Rs.320      | Rs.210
  Margin per order    | Rs.179      | Rs.89
  Margin %            | 35.9%       | 29.8%
  CAC (get 1 customer)| Rs.180      | Rs.60
  Repeat orders       | 3           | 5
  Lifetime margin     | Rs.537      | Rs.445
  LTV / CAC ratio     | 2.98        | 7.42

Calculation / steps:
  1. Margin A = 499 - 320 = Rs.179; margin % = 179/499 x 100 = 35.9%.
  2. Margin B = 299 - 210 = Rs.89; margin % = 89/299 x 100 = 29.8%.
  3. Lifetime margin A = 179 x 3 = Rs.537; LTV/CAC = 537/180 = 2.98.
  4. Lifetime margin B = 89 x 5 = Rs.445; LTV/CAC = 445/60 = 7.42.
  5. Rule of thumb: LTV/CAC above 3 is healthy; B is much safer.
Result: Case A earns more per order, but Case B is healthier: LTV/CAC 7.42 vs 2.98.
Conclusion: Numbers show B grows safely because customers return and CAC is low.
Reflection / precaution: Use same time period for both cases, else comparison becomes unfair.`,
    sampleInput: `Case A (sample): price Rs.499, cost Rs.320, CAC Rs.180, repeat orders 3. Case B: price Rs.299, cost Rs.210, CAC Rs.60, repeat orders 5.`,
    sampleOutput: `Case A earns more per order, but Case B is healthier: LTV/CAC 7.42 vs 2.98.`,
    explanation: [
      "CAC means money spent to get one new customer.",
      "LTV means total margin earned from one customer in full life.",
      "High margin alone is not enough if customers do not return.",
      "LTV/CAC ratio quickly shows if growth is profitable or dangerous.",
    ],
  },
  "entrepreneurial-mindset:4": {
    language: "Worked record / observation format",
    algorithm: [
      "Fix title and one-line value proposition for target customer.",
      "Estimate subscribers, price and selling days; calculate revenue.",
      "List variable costs and fixed costs separately.",
      "Calculate contribution, break-even point and monthly profit.",
      "Check if break-even subscribers are realistically reachable.",
    ],
    program: `WORKED RECORD - Business title, proposition, and finance sheet
Aim: Create business title, value proposition and a simple monthly finance sheet.
Given / sample data: Sample: 'StudyFuel' - healthy evening snacks subscription for hostel students. Price Rs.60/pack, 25 days/month, 120 subscribers.
Setup / materials: Finance sheet, price survey of 3 nearby shops (Rs.50-80 per snack pack).

Observation table / canvas / readings:
  Item                    | Calculation            | Amount (Rs./month)
  Revenue                 | 120 x 60 x 25          | 1,80,000
  Raw material + packing  | 120 x 34 x 25          | 1,02,000
  Delivery (2 students)   | fixed                  | 12,000
  Rent (small kitchen)    | fixed                  | 8,000
  Gas, electricity, misc  | fixed                  | 6,000
  Marketing               | fixed                  | 4,000
  Total cost              | sum of above costs     | 1,32,000
  Profit                  | 1,80,000 - 1,32,000    | 48,000

Calculation / steps:
  1. Contribution per pack = price 60 - variable cost 34 = Rs.26.
  2. Fixed cost/month = 12,000 + 8,000 + 6,000 + 4,000 = Rs.30,000.
  3. Break-even packs = 30,000 / 26 = 1,154 packs per month.
  4. Break-even subscribers = 1,154 / 25 days = 47 subscribers (approx).
  5. At 120 subscribers profit = Rs.48,000/month, above break-even, so viable.
Result: Title: StudyFuel. Proposition: fresh healthy snacks at hostel door, Rs.60/day. Break-even 47 subscribers; profit Rs.48,000/month at 120 subscribers.
Conclusion: Finance sheet shows idea is viable only after crossing 47 subscribers.
Reflection / precaution: Keep 10% safety margin in costs; prices of raw material can rise.`,
    sampleInput: `Sample: 'StudyFuel' - healthy evening snacks subscription for hostel students. Price Rs.60/pack, 25 days/month, 120 subscribers.`,
    sampleOutput: `Title: StudyFuel. Proposition: fresh healthy snacks at hostel door, Rs.60/day. Break-even 47 subscribers; profit Rs.48,000/month at 120 subscribers.`,
    explanation: [
      "Value proposition answers: why will customer choose us?",
      "Variable cost changes with each pack; fixed cost stays same.",
      "Break-even is the point where profit becomes zero, then positive.",
      "Finance sheet must use realistic numbers, not hopeful numbers.",
    ],
  },
  "entrepreneurial-mindset:5": {
    language: "Worked record / observation format",
    algorithm: [
      "Write problem, solution, market, money and ask in 5 slides.",
      "Use AI to shorten script and improve opening line.",
      "Add one strong number to each slide.",
      "Practise with timer till pitch fits 2 minutes.",
      "Take feedback, note 2 improvements, update pitch.",
    ],
    program: `WORKED RECORD - AI-enhanced product pitch
Aim: Prepare and deliver a 2-minute product pitch improved with AI feedback.
Given / sample data: Product (sample): StudyFuel snack subscription. Audience: 3 faculty + 20 students. Time limit 2 minutes.
Setup / materials: Pitch slides (5), AI tool for script polish, timer, feedback sheet.

Observation table / canvas / readings:
  Slide | Content (sample)                    | Time
  1     | Problem: hostel snacks are junk     | 20 sec
  2     | Solution: StudyFuel fresh pack      | 25 sec
  3     | Market: 900 hostel students         | 20 sec
  4     | Money: Rs.60/pack, break-even 47    | 30 sec
  5     | Ask: pilot in 1 hostel for 1 month  | 25 sec
  Feedback received: 'Add taste options' (students),
                     'Show food licence plan' (faculty)

Calculation / steps:
  1. First script was 3 min 10 sec; AI helped cut repeated lines.
  2. Final script word count about 260 words = 2 minutes speaking.
  3. Added one number per slide: 900 students, Rs.60, break-even 47.
  4. Practised 3 times with timer: 2:05, 1:58, 1:55 - within limit.
  5. Noted 2 feedback points and added taste options slide line.
Result: Pitch delivered in 1 min 55 sec; audience understood problem, product and money plan.
Conclusion: AI improves wording and flow, but facts and confidence must come from us.
Reflection / precaution: Do not read slides word by word; keep eye contact and speak slowly.`,
    sampleInput: `Product (sample): StudyFuel snack subscription. Audience: 3 faculty + 20 students. Time limit 2 minutes.`,
    sampleOutput: `Pitch delivered in 1 min 55 sec; audience understood problem, product and money plan.`,
    explanation: [
      "Good pitch order: problem first, then solution, then money.",
      "Numbers make pitch believable; only adjectives do not.",
      "Clear 'ask' at end tells audience what help you need.",
      "Feedback is free market research; write it down immediately.",
    ],
  },
  "entrepreneurial-mindset:6": {
    language: "Worked record / observation format",
    algorithm: [
      "Find one daily problem and survey at least 30 users.",
      "If 60%+ users face it, formulate idea in one line.",
      "Fill all 9 BMC blocks for the idea.",
      "Estimate daily orders, revenue and monthly cost.",
      "Plan a small MVP test with one clear success target.",
    ],
    program: `WORKED RECORD - Startup idea formulation and BMC preparation
Aim: Formulate a startup idea from a real problem and prepare its BMC.
Given / sample data: Problem survey (sample): 30 students asked, 22 lose 20+ min daily in canteen queue. Idea: QueueLess pre-order pickup counter.
Setup / materials: Survey form, BMC sheet, prototype sketch on paper.

Observation table / canvas / readings:
  Survey result: 22/30 students face queue problem (73%)
  Customer segments : students with 1-hour lunch break
  Value proposition : order in class, pickup in 2 minutes
  Channels          : mobile web page + pickup counter board
  Revenue           : Rs.4 fee/order; canteen pays Rs.2/order
  Key activities    : order slots, token display, feedback
  Key resources     : web app, token screen, 1 counter staff
  Key partners      : canteen contractor, college IT cell
  Cost structure    : hosting Rs.500/month, screen Rs.6,000 one-time

Calculation / steps:
  1. Problem strength = 22/30 = 73% students affected: strong problem.
  2. Expected orders: 300/day. Revenue = 300 x (4+2) = Rs.1,800/day.
  3. Monthly revenue (25 days) = 1,800 x 25 = Rs.45,000.
  4. Monthly cost approx Rs.500 hosting + Rs.3,000 support = Rs.3,500.
  5. MVP test plan: 1 counter, 1 week, target pickup time under 3 minutes.
Result: Idea validated by survey (73%); BMC complete; MVP test planned for 1 week at 1 counter.
Conclusion: Start from a real, measured problem; BMC then converts idea into business plan.
Reflection / precaution: Survey more than friends only, else result will be biased.`,
    sampleInput: `Problem survey (sample): 30 students asked, 22 lose 20+ min daily in canteen queue. Idea: QueueLess pre-order pickup counter.`,
    sampleOutput: `Idea validated by survey (73%); BMC complete; MVP test planned for 1 week at 1 counter.`,
    explanation: [
      "Idea formulation starts from problem, not from technology.",
      "Survey percentage shows problem is real and big enough.",
      "BMC connects customer, value, revenue and cost in one view.",
      "MVP is smallest test version; learn before spending big money.",
    ],
  },
  "engineering-explorations:1": {
    language: "Worked record / observation format",
    algorithm: [
      "Draw XY line and decide scale (1:1 here).",
      "Plot point views using distances from HP and VP.",
      "Draw line views using true length and inclination angle.",
      "Draw plane and solid views; check alignment of projectors.",
      "Label views, dimensions and title block neatly.",
    ],
    program: `WORKED RECORD - Orthographic projections of points, lines, planes and solids
Aim: Draw front view, top view and side view of given point, line, plane and solid.
Given / sample data: Sample: point P 30 mm above HP, 40 mm in front of VP. Line AB 60 mm inclined 30 deg to HP. Square plane 40 mm side. Cylinder dia 40 mm, height 60 mm.
Setup / materials: Drawing sheet, mini drafter, pencils HB and 2H, scale, protractor.

Observation table / canvas / readings:
  Object        | Front view          | Top view
  Point P       | 30 mm above XY line | 40 mm below XY line
  Line AB 60 mm | length 52 mm (60 cos30) | length 60 mm if parallel to VP
  Square plane  | line (edge view)    | square 40 x 40 mm
  Cylinder      | rectangle 40 x 60   | circle dia 40 mm
  Side view of cylinder: rectangle 40 x 60 mm
  XY line drawn first; all views aligned vertically/horizontally

Calculation / steps:
  1. Draw XY reference line; mark projector lines vertical for point P.
  2. Point: front view 30 mm above XY, top view 40 mm below XY, same projector.
  3. Line AB: apparent length in front view = 60 x cos(30) = 52 mm.
  4. Plane parallel to HP: top view true shape square, front view a line.
  5. Cylinder axis vertical: top view circle, front and side views rectangles.
Result: All views drawn to scale; front/top views aligned on same projectors.
Conclusion: Orthographic projection shows 3D object in 2D views without distortion of parallel faces.
Reflection / precaution: Keep construction lines light; darken only final outlines.`,
    sampleInput: `Sample: point P 30 mm above HP, 40 mm in front of VP. Line AB 60 mm inclined 30 deg to HP. Square plane 40 mm side. Cylinder dia 40 mm, height 60 mm.`,
    sampleOutput: `All views drawn to scale; front/top views aligned on same projectors.`,
    explanation: [
      "HP is horizontal plane, VP is vertical plane; XY is their meeting line.",
      "Front view shows height and width; top view shows width and depth.",
      "Views of same point always lie on one vertical projector line.",
      "True shape appears only in view parallel to that face.",
    ],
  },
  "engineering-explorations:2": {
    language: "Worked record / observation format",
    algorithm: [
      "Draw isometric axes at 120 degrees to each other.",
      "Mark dimensions along the three axes only.",
      "Build block faces with lines parallel to axes.",
      "Draw cylinder ellipse by four-centre method.",
      "Darken visible edges and add dimensions.",
    ],
    program: `WORKED RECORD - Isometric projection of solids
Aim: Draw isometric view of a stepped block and a cylinder.
Given / sample data: Sample: block 60 x 40 x 20 mm with step 30 x 40 x 20 mm on top. Cylinder dia 40 mm, height 50 mm.
Setup / materials: Drawing sheet, isometric scale, 30-degree set square, compass.

Observation table / canvas / readings:
  Item              | Isometric drawing value
  Axes              | 120 deg apart; two axes at 30 deg to horizontal
  Block length      | 60 mm along right axis (foreshortened 0.816 if true isometric)
  Block width       | 40 mm along left axis
  Block height      | 20 mm vertical; step adds 20 mm more
  Cylinder top      | ellipse, major axis 40 mm, minor axis 23 mm
  Cylinder height   | 50 mm vertical from base ellipse centre

Calculation / steps:
  1. Draw three isometric axes 120 deg apart from one origin point.
  2. Mark length and width along inclined axes, height vertical.
  3. Complete box, then cut step portion and darken visible edges.
  4. For cylinder, draw rhombus 40 mm side, then four-centre ellipse inside.
  5. Draw side lines tangent to top and bottom ellipses; darken visible part.
Result: Isometric views of stepped block and cylinder completed with dimensions.
Conclusion: Isometric view shows three faces in one drawing, easy to imagine the solid.
Reflection / precaution: Hidden edges are normally not shown in isometric view.`,
    sampleInput: `Sample: block 60 x 40 x 20 mm with step 30 x 40 x 20 mm on top. Cylinder dia 40 mm, height 50 mm.`,
    sampleOutput: `Isometric views of stepped block and cylinder completed with dimensions.`,
    explanation: [
      "Isometric means equal measure along all three axes.",
      "Circle becomes ellipse in isometric view.",
      "Lines parallel in object stay parallel in isometric drawing.",
      "It is a pictorial view, not used for manufacturing dimensions.",
    ],
  },
  "engineering-explorations:3": {
    language: "Worked record / observation format",
    algorithm: [
      "Sketch base profile with full dimensions.",
      "Extrude base and wall; add holes and fillet.",
      "Verify dimensions in model before export.",
      "Export STL in mm units.",
      "Slice with chosen settings and preview first layers.",
    ],
    program: `WORKED RECORD - 3D model in Solid Edge and slicing preparation
Aim: Create a 3D bracket model in Solid Edge, export STL and slice it for printing.
Given / sample data: Sample bracket: base 60 x 40 x 6 mm, wall 60 x 6 x 40 mm, two holes dia 6 mm, fillet R4.
Setup / materials: Solid Edge software, slicing software (Cura/PrusaSlicer), computer.

Observation table / canvas / readings:
  Step              | Setting / value (sample)
  Sketch 1 (base)   | rectangle 60 x 40 mm, extrude 6 mm
  Sketch 2 (wall)   | rectangle 60 x 40 mm on edge, extrude 6 mm
  Holes             | 2 holes dia 6 mm, cut through base
  Fillet            | R4 mm on inner corner
  Export            | STL file, units mm, fine resolution
  Slicer: layer     | 0.2 mm, infill 20%, PLA, nozzle 200 C, bed 60 C
  Slicer estimate   | print time 1 h 35 min, filament 18 g

Calculation / steps:
  1. Draw base sketch with dimensions, extrude 6 mm.
  2. Draw wall sketch on back face, extrude 6 mm; union is automatic.
  3. Place two dia 6 mm hole sketches, cut through all.
  4. Apply R4 fillet; check model mass properties and dimensions.
  5. Export STL, open in slicer, set layer/infill, slice and preview layers.
Result: Bracket model created, STL exported, sliced: 1 h 35 min, 18 g filament estimated.
Conclusion: CAD model plus slicing converts a drawing idea into printable layers.
Reflection / precaution: Check units are mm before export, else print size becomes wrong.`,
    sampleInput: `Sample bracket: base 60 x 40 x 6 mm, wall 60 x 6 x 40 mm, two holes dia 6 mm, fillet R4.`,
    sampleOutput: `Bracket model created, STL exported, sliced: 1 h 35 min, 18 g filament estimated.`,
    explanation: [
      "Sketch + extrude is the basic way to build most CAD parts.",
      "STL file stores surface as small triangles; slicer cuts it into layers.",
      "Layer height and infill decide print time and strength.",
      "Preview in slicer catches floating parts before printing.",
    ],
  },
  "engineering-explorations:4": {
    language: "Worked record / observation format",
    algorithm: [
      "Load same STL; fix printer and material profile.",
      "Vary layer thickness; note time and filament.",
      "Vary orientation; note support need and time.",
      "Vary infill percentage; note time and filament.",
      "Compare table and choose balanced settings with reason.",
    ],
    program: `WORKED RECORD - Slicing STL: effect of layer thickness, orientation and infill
Aim: Study how layer thickness, orientation and infill change build time and material use.
Given / sample data: Sample part: 40 x 40 x 40 mm cube STL with 10 mm through hole. PLA material.
Setup / materials: Slicing software, same STL file for all trials.

Observation table / canvas / readings:
  Trial | Layer (mm) | Orientation | Infill | Time     | Filament
  1     | 0.12       | flat        | 20%    | 2 h 50 m | 26 g
  2     | 0.20       | flat        | 20%    | 1 h 55 m | 25 g
  3     | 0.28       | flat        | 20%    | 1 h 25 m | 24 g
  4     | 0.20       | on side     | 20%    | 2 h 10 m | 27 g (supports)
  5     | 0.20       | flat        | 50%    | 2 h 40 m | 38 g
  6     | 0.20       | flat        | 100%   | 3 h 45 m | 61 g

Calculation / steps:
  1. Keep STL and printer same; change only one parameter per trial.
  2. Layer 0.12 to 0.28 mm: time falls 2:50 to 1:25, surface becomes rough.
  3. Orientation on side needs supports: time and filament both increase.
  4. Infill 20% to 100%: filament 25 g to 61 g, time nearly doubles.
  5. Best balance for class model: 0.20 mm layer, flat, 20% infill.
Result: Thicker layer and low infill save time/material; flat orientation avoids supports.
Conclusion: Slicing parameters trade off quality, strength, time and cost.
Reflection / precaution: Record slicer name and version; estimates differ between slicers.`,
    sampleInput: `Sample part: 40 x 40 x 40 mm cube STL with 10 mm through hole. PLA material.`,
    sampleOutput: `Thicker layer and low infill save time/material; flat orientation avoids supports.`,
    explanation: [
      "Layer thickness controls surface finish and number of layers.",
      "Orientation decides support need and strength direction.",
      "Infill is inner filling; more infill means stronger but heavier part.",
      "Good engineer chooses settings by purpose, not maximum always.",
    ],
  },
  "engineering-explorations:5": {
    language: "Worked record / observation format",
    algorithm: [
      "Slice model with supports and 0.05 mm layers.",
      "Check resin, vat and platform before starting print.",
      "Print, then wash part in IPA with gloves on.",
      "UV cure, remove supports, finish surface.",
      "Measure dimensions and record error.",
    ],
    program: `WORKED RECORD - 3D printing of a simple cube by SLA printer
Aim: Print a 20 mm cube using Stereolithography (SLA) resin printer and measure it.
Given / sample data: Sample: cube 20 x 20 x 20 mm STL, standard resin, layer 0.05 mm, exposure 2.5 s/layer.
Setup / materials: SLA printer, resin vat, IPA wash, UV curing unit, gloves, vernier caliper.

Observation table / canvas / readings:
  Stage              | Value / observation (sample)
  Slicing            | layer 0.05 mm, supports on bottom face
  Printing           | 400 layers, total time about 55 min
  Washing            | IPA wash 5 min, air dry 10 min
  Curing            | UV cure 10 min for full strength
  Measured size      | 20.1 x 19.9 x 20.0 mm (vernier)
  Surface            | smooth, layer lines almost invisible
  Support marks      | small dots on bottom face, sanded lightly

Calculation / steps:
  1. Slice cube with supports; check resin level and vat film clean.
  2. Print: UV light cures one resin layer at a time, platform lifts slowly.
  3. Remove part with gloves; wash in IPA to remove uncured resin.
  4. UV cure 10 min; remove supports carefully with cutter.
  5. Measure all three sides with vernier; compare with 20 mm target.
Result: Cube printed successfully; size within 0.1 mm of target, smooth surface finish.
Conclusion: SLA gives high accuracy and smooth finish, good for detailed small parts.
Reflection / precaution: Wear gloves; uncured resin is harmful to skin. Cure waste resin before disposal.`,
    sampleInput: `Sample: cube 20 x 20 x 20 mm STL, standard resin, layer 0.05 mm, exposure 2.5 s/layer.`,
    sampleOutput: `Cube printed successfully; size within 0.1 mm of target, smooth surface finish.`,
    explanation: [
      "SLA cures liquid resin with UV light layer by layer.",
      "Thin 0.05 mm layers give smooth surface and fine detail.",
      "Washing and curing are compulsory post-processing steps.",
      "Resin printing needs safety care unlike PLA filament printing.",
    ],
  },
  "engineering-explorations:6": {
    language: "Worked record / observation format",
    algorithm: [
      "Fix object on turntable and calibrate scanner.",
      "Scan from multiple angles for full coverage.",
      "Clean point cloud and generate mesh.",
      "Measure key dimensions; verify with caliper.",
      "Rebuild CAD model from measured dimensions.",
    ],
    program: `WORKED RECORD - 3D scanning and reverse engineering of a real object
Aim: Scan a real object of unknown dimensions and rebuild its CAD model.
Given / sample data: Sample object: plastic bottle cap. Scanner output point cloud about 1,20,000 points.
Setup / materials: 3D scanner, turntable, scanning software, vernier caliper, CAD software.

Observation table / canvas / readings:
  Measurement          | Scanner/CAD value | Caliper value
  Outer diameter       | 30.2 mm           | 30.0 mm
  Height               | 15.1 mm           | 15.0 mm
  Wall thickness       | 1.2 mm            | 1.2 mm
  Top face             | flat circle       | flat
  Side grip ribs       | 36 ribs counted   | 36 ribs
  Mesh after cleaning  | 85,000 triangles, holes filled

Calculation / steps:
  1. Place cap on turntable; scan from 8 angles to cover all sides.
  2. Merge scans, remove noise points and table surface points.
  3. Convert point cloud to mesh; fill small holes in software.
  4. Measure diameter/height in software; verify with vernier caliper.
  5. Rebuild simple CAD: cylinder dia 30, height 15, shell 1.2, add ribs.
Result: Cap scanned and reverse-engineered; CAD size matches caliper within 0.2 mm.
Conclusion: Reverse engineering converts a physical part into editable CAD data.
Reflection / precaution: Shiny/transparent surfaces scan poorly; use scanning spray if needed.`,
    sampleInput: `Sample object: plastic bottle cap. Scanner output point cloud about 1,20,000 points.`,
    sampleOutput: `Cap scanned and reverse-engineered; CAD size matches caliper within 0.2 mm.`,
    explanation: [
      "3D scanner captures surface points without touching object.",
      "Point cloud becomes mesh of small triangles.",
      "Reverse engineering is used for spare parts with no drawing.",
      "Always verify scan dimensions with a physical instrument.",
    ],
  },
  "engineering-explorations:7": {
    language: "Worked record / observation format",
    algorithm: [
      "Draw sketch with dimensions and take clear photo.",
      "Upload sketch to AI conversion tool.",
      "List sketch values vs AI output values in table.",
      "Correct wrong dimensions in CAD software.",
      "Add missing features and save final model.",
    ],
    program: `WORKED RECORD - AI-based sketch to CAD conversion
Aim: Convert a hand sketch into a CAD model using an AI tool and correct its errors.
Given / sample data: Sample sketch: L-bracket, base 50 x 30 mm, height 40 mm, thickness 5 mm, hole dia 8 mm (dimensions written on sketch).
Setup / materials: Paper sketch photo, AI sketch-to-CAD tool, CAD software for correction.

Observation table / canvas / readings:
  Feature        | Sketch value | AI output | After my correction
  Base length    | 50 mm        | 50 mm     | 50 mm
  Base width     | 30 mm        | 32 mm     | 30 mm
  Height         | 40 mm        | 40 mm     | 40 mm
  Thickness      | 5 mm         | 6 mm      | 5 mm
  Hole diameter  | 8 mm         | missing   | 8 mm added
  Fillet         | R3 noted     | missing   | R3 added

Calculation / steps:
  1. Draw neat sketch with all dimensions written clearly; take straight photo.
  2. Upload to AI tool; it detects lines and creates 3D solid in 1 minute.
  3. Compare every AI dimension with sketch table above.
  4. Correct width 32 to 30, thickness 6 to 5 in CAD.
  5. Add missing hole and fillet manually; save final model.
Result: AI created basic solid quickly; after corrections model matches sketch fully.
Conclusion: AI sketch-to-CAD saves starting time, but human checking is compulsory.
Reflection / precaution: Write dimensions clearly on sketch; AI cannot guess missing sizes.`,
    sampleInput: `Sample sketch: L-bracket, base 50 x 30 mm, height 40 mm, thickness 5 mm, hole dia 8 mm (dimensions written on sketch).`,
    sampleOutput: `AI created basic solid quickly; after corrections model matches sketch fully.`,
    explanation: [
      "AI reads sketch lines and guesses 3D shape from them.",
      "Dimension text on sketch improves AI accuracy greatly.",
      "Missing features like holes are common AI errors.",
      "Engineer remains responsible for final model correctness.",
    ],
  },
  "engineering-explorations:8": {
    language: "Worked record / observation format",
    algorithm: [
      "Prepare clean 2D drawing with views and dimensions.",
      "Upload to AI 2D-to-3D conversion tool.",
      "Measure AI model and compare with drawing table.",
      "Correct errors and add missing features in CAD.",
      "Save verified 3D model with drawing reference.",
    ],
    program: `WORKED RECORD - AI conversion of 2D drawings to 3D models
Aim: Convert a 2D engineering drawing (front/top views) into a 3D model using AI, then verify.
Given / sample data: Sample drawing: stepped shaft, dia 30 mm length 40 mm, dia 20 mm length 30 mm, total length 70 mm.
Setup / materials: 2D drawing PDF/image, AI 2D-to-3D tool, CAD software, dimension checklist.

Observation table / canvas / readings:
  Feature          | Drawing value | AI model value | Status
  Big diameter     | 30 mm         | 30 mm          | correct
  Small diameter   | 20 mm         | 20 mm          | correct
  Big part length  | 40 mm         | 38 mm          | corrected to 40
  Small part length| 30 mm         | 32 mm          | corrected to 30
  Total length     | 70 mm         | 70 mm          | correct
  Chamfer          | 2 x 45 deg    | missing        | added manually

Calculation / steps:
  1. Upload front and top view drawing to AI tool with scale information.
  2. AI identifies circles/rectangles and builds revolved shaft model.
  3. Measure model diameters and lengths; fill comparison table.
  4. Correct step position from 38 mm to 40 mm in CAD.
  5. Add 2 x 45 deg chamfer; export final model and drawing check.
Result: 3D stepped shaft obtained; 2 dimensions corrected, chamfer added; model verified.
Conclusion: AI converts old 2D drawings to 3D fast, useful for legacy parts digitisation.
Reflection / precaution: Keep original drawing as master; AI model must match it, not reverse.`,
    sampleInput: `Sample drawing: stepped shaft, dia 30 mm length 40 mm, dia 20 mm length 30 mm, total length 70 mm.`,
    sampleOutput: `3D stepped shaft obtained; 2 dimensions corrected, chamfer added; model verified.`,
    explanation: [
      "Front view of shaft shows lengths; side/top view shows diameters.",
      "AI matches views to guess the 3D solid shape.",
      "Step position errors are common; checking table catches them.",
      "Verified 3D model can then be used for CNC or 3D printing.",
    ],
  },
  "exploring-science:1": {
    language: "Worked record / observation format",
    algorithm: [
      "Find least count and check zero error first.",
      "Measure diameter and length 3 times at different places.",
      "Take mean values and calculate volume.",
      "Propagate error using dV/V = 2(dd/d) + (dL/L).",
      "Write result with +/- error and unit.",
    ],
    program: `WORKED RECORD - Error analysis and propagation using Vernier calipers
Aim: Measure diameter and length of a cylinder, find volume and estimate error.
Given / sample data: Sample cylinder. Vernier calipers: 1 MSD = 1 mm, 10 VSD = 9 mm.
Setup / materials: Vernier calipers, metal cylinder, calculator.

Observation table / canvas / readings:
  Least count = 1 MSD - 1 VSD = 1 - 0.9 = 0.1 mm = 0.01 cm
  Trial | Diameter (cm) | Length (cm)
  1     | 2.37          | 5.12
  2     | 2.38          | 5.13
  3     | 2.36          | 5.11
  Mean diameter d = 2.37 cm; mean length L = 5.12 cm
  Zero error checked: 0.00 cm, no correction needed

Calculation / steps:
  1. Volume V = pi x (d/2)^2 x L = 3.1416 x (1.185)^2 x 5.12 = 22.59 cm^3.
  2. Error in d and L is least count = 0.01 cm each.
  3. Relative error dV/V = 2(dd/d) + (dL/L) = 2(0.01/2.37) + 0.01/5.12.
  4. dV/V = 0.0084 + 0.0020 = 0.0104, i.e. about 1.04% error.
  5. Absolute error dV = 0.0104 x 22.59 = 0.23 cm^3.
Result: Volume of cylinder = 22.59 +/- 0.23 cm^3 (error about 1.04%).
Conclusion: Repeated readings and error propagation give a result with honest uncertainty.
Reflection / precaution: Close jaws gently; tight closing bends the object reading and jaw.`,
    sampleInput: `Sample cylinder. Vernier calipers: 1 MSD = 1 mm, 10 VSD = 9 mm.`,
    sampleOutput: `Volume of cylinder = 22.59 +/- 0.23 cm^3 (error about 1.04%).`,
    explanation: [
      "Least count is smallest length the instrument can measure.",
      "Diameter error counts twice because volume depends on d squared.",
      "Averaging 3 readings reduces random error.",
      "Result without error estimate is incomplete in physics.",
    ],
  },
  "exploring-science:2": {
    language: "Worked record / observation format",
    algorithm: [
      "Find least count from pitch and circular divisions.",
      "Note zero error and its correction sign.",
      "Measure wire diameter 3 times at different points.",
      "Apply correction, take mean, calculate area.",
      "Propagate error: dA/A = 2(dd/d); write result with error.",
    ],
    program: `WORKED RECORD - Error analysis and propagation using screw gauge
Aim: Measure diameter of a wire, find cross-section area and estimate error.
Given / sample data: Sample copper wire. Screw gauge: pitch 0.5 mm, circular scale 50 divisions, zero error -0.02 mm.
Setup / materials: Screw gauge, copper wire, calculator.

Observation table / canvas / readings:
  Least count = pitch / divisions = 0.5 / 50 = 0.01 mm
  Zero error = -0.02 mm, so correction = +0.02 mm
  Trial | Main scale (mm) | Circular div | Corrected dia (mm)
  1     | 1.0             | 22           | 1.0 + 0.22 + 0.02 = 1.24
  2     | 1.0             | 23           | 1.25
  3     | 1.0             | 21           | 1.23
  Mean diameter d = 1.24 mm

Calculation / steps:
  1. Area A = pi d^2 / 4 = 3.1416 x (1.24)^2 / 4 = 1.21 mm^2.
  2. Error in diameter dd = least count = 0.01 mm.
  3. Relative error dA/A = 2(dd/d) = 2 x 0.01 / 1.24 = 0.0161 = 1.61%.
  4. Absolute error dA = 0.0161 x 1.21 = 0.02 mm^2.
  5. Diameter is small, so percentage error is bigger than vernier case.
Result: Wire diameter = 1.24 mm; area = 1.21 +/- 0.02 mm^2 (error about 1.61%).
Conclusion: Screw gauge measures small thickness accurately, but error % still matters.
Reflection / precaution: Use ratchet only for final tightening; force damages wire and screw.`,
    sampleInput: `Sample copper wire. Screw gauge: pitch 0.5 mm, circular scale 50 divisions, zero error -0.02 mm.`,
    sampleOutput: `Wire diameter = 1.24 mm; area = 1.21 +/- 0.02 mm^2 (error about 1.61%).`,
    explanation: [
      "Pitch is distance moved in one full rotation of screw.",
      "Negative zero error means add correction to reading.",
      "Ratchet gives same gentle pressure every time.",
      "Area depends on d squared, so diameter error doubles in area.",
    ],
  },
  "exploring-science:3": {
    language: "Worked record / observation format",
    algorithm: [
      "Set spectrometer and focus sodium spectral line.",
      "Measure first-order angle on both sides; repeat.",
      "Take mean theta and calculate sin(theta).",
      "Use d = m lambda / sin(theta) with known lambda.",
      "Convert to lines per mm and compare with grating label.",
    ],
    program: `WORKED RECORD - Measurement of grating constant using diffraction grating
Aim: Find grating constant (distance between two lines) using known wavelength.
Given / sample data: Sodium light wavelength lambda = 589.3 nm. First order m = 1. Sample angles below.
Setup / materials: Spectrometer, diffraction grating, sodium lamp.

Observation table / canvas / readings:
  Order m | Angle theta (deg) | sin(theta)
  1 (left)  | 20.6            | 0.352
  1 (right) | 20.8            | 0.355
  1 (repeat)| 20.7            | 0.354
  Mean theta = 20.7 deg; sin(theta) = 0.354
  Grating equation: d sin(theta) = m lambda

Calculation / steps:
  1. d = m lambda / sin(theta) = 1 x 589.3 nm / 0.354.
  2. d = 1667 nm = 1.667 micrometre.
  3. Lines per mm N = 1/d = 1 / 0.001667 mm = 600 lines/mm approx.
  4. Check: 600 lines/mm grating is a standard lab grating. Correct.
  5. Angle error 0.1 deg gives about 0.5% error in d.
Result: Grating constant d = 1.667 micrometre; about 600 lines per mm.
Conclusion: Diffraction angle measurement gives very small line spacing accurately.
Reflection / precaution: Keep grating normal to light; tilt changes measured angle.`,
    sampleInput: `Sodium light wavelength lambda = 589.3 nm. First order m = 1. Sample angles below.`,
    sampleOutput: `Grating constant d = 1.667 micrometre; about 600 lines per mm.`,
    explanation: [
      "Grating has thousands of fine lines; each acts as a slit.",
      "Bright lines form where path difference is whole wavelengths.",
      "Smaller d gives bigger diffraction angle for same lambda.",
      "Measuring both sides cancels zero error of spectrometer.",
    ],
  },
  "exploring-science:4": {
    language: "Worked record / observation format",
    algorithm: [
      "Note grating lines/mm and calculate d in nm.",
      "Measure first-order angle for green line on both sides.",
      "Take mean theta; calculate lambda = d sin(theta)/m.",
      "Check with second order if visible.",
      "Compare with known colour range and write error.",
    ],
    program: `WORKED RECORD - Measurement of wavelength of light using diffraction grating
Aim: Find wavelength of green light using known grating constant.
Given / sample data: Grating 600 lines/mm, so d = 1.667 micrometre = 1667 nm. First order m = 1.
Setup / materials: Spectrometer, diffraction grating, green LED/mercury lamp.

Observation table / canvas / readings:
  Order m | Angle theta (deg) | sin(theta)
  1 (left)  | 18.5            | 0.317
  1 (right) | 18.7            | 0.321
  1 (repeat)| 18.6            | 0.319
  Mean theta = 18.6 deg; sin(theta) = 0.319
  Grating equation: lambda = d sin(theta) / m

Calculation / steps:
  1. lambda = 1667 nm x 0.319 / 1 = 532 nm.
  2. Green light range is about 495-570 nm; 532 nm is inside. Correct.
  3. Second order check: sin(theta2) = 2 x 532/1667 = 0.638, theta2 = 39.6 deg.
  4. If second order angle matches near 39.6 deg, result is confirmed.
  5. Angle error 0.1 deg gives wavelength error about 3 nm.
Result: Wavelength of green light = 532 +/- 3 nm approx.
Conclusion: Grating spectrometer measures wavelength accurately from angle alone.
Reflection / precaution: Use same order line on both sides; do not mix colours/orders.`,
    sampleInput: `Grating 600 lines/mm, so d = 1.667 micrometre = 1667 nm. First order m = 1.`,
    sampleOutput: `Wavelength of green light = 532 +/- 3 nm approx.`,
    explanation: [
      "This experiment is reverse of grating constant experiment.",
      "Longer wavelength (red) bends more than shorter (violet).",
      "Higher order gives bigger angle and better accuracy.",
      "Spectrometer angle least count decides wavelength error.",
    ],
  },
  "exploring-science:5": {
    language: "Worked record / observation format",
    algorithm: [
      "Connect R1 to SEELab; note V and I; calculate R = V/I.",
      "Repeat for R2, then series and parallel combinations.",
      "For capacitors, charge through known R and note time constant tau.",
      "Calculate C = tau/R for C1, C2, series and parallel.",
      "Compare measured combination values with formula values.",
    ],
    program: `WORKED RECORD - Unknown resistances and capacitors in series and parallel using SEELab 3.0
Aim: Find unknown R and C values and verify series/parallel combination rules.
Given / sample data: Sample readings with SEELab 3.0: voltage, current for resistors; RC time constant for capacitors with R = 10 kilo-ohm.
Setup / materials: SEELab 3.0 module, unknown resistors R1 R2, capacitors C1 C2, connecting wires.

Observation table / canvas / readings:
  Component   | V (volt) | I (mA) | R = V/I (ohm)
  R1          | 2.0      | 2.0    | 1000
  R2          | 2.0      | 1.0    | 2000
  R1+R2 series| 3.0      | 1.0    | 3000
  R1||R2 parall.| 2.0    | 3.0    | 667
  Capacitor   | tau = RC (sec) | C = tau/R
  C1          | 0.10           | 10 microF
  C2          | 0.20           | 20 microF
  C series    | 0.067          | 6.7 microF;  C parallel tau 0.30, C = 30 microF

Calculation / steps:
  1. R1 = 2.0/0.002 = 1000 ohm; R2 = 2.0/0.001 = 2000 ohm.
  2. Series R = R1 + R2 = 3000 ohm. Measured 3000 ohm. Verified.
  3. Parallel R = (1000 x 2000)/(3000) = 667 ohm. Measured 667. Verified.
  4. C1 = 0.10/10000 = 10 microF; C2 = 0.20/10000 = 20 microF.
  5. C series = (10 x 20)/30 = 6.7 microF; C parallel = 10 + 20 = 30 microF. Both match tau readings.
Result: R1 = 1 kilo-ohm, R2 = 2 kilo-ohm; C1 = 10 microF, C2 = 20 microF. Series/parallel rules verified.
Conclusion: Resistors add in series; capacitors add in parallel - opposite behaviour.
Reflection / precaution: Discharge capacitor fully before changing connections.`,
    sampleInput: `Sample readings with SEELab 3.0: voltage, current for resistors; RC time constant for capacitors with R = 10 kilo-ohm.`,
    sampleOutput: `R1 = 1 kilo-ohm, R2 = 2 kilo-ohm; C1 = 10 microF, C2 = 20 microF. Series/parallel rules verified.`,
    explanation: [
      "Ohm's law R = V/I gives unknown resistance from readings.",
      "Series resistance is sum; parallel resistance is less than smallest.",
      "Time constant tau = RC is time to charge to 63% of final voltage.",
      "Capacitor combination rule is opposite to resistor rule.",
    ],
  },
  "exploring-science:6": {
    language: "Worked record / observation format",
    algorithm: [
      "Connect transistor with VCE fixed at 5 V using SEELab supplies.",
      "Increase VBE in small steps; note IB each time.",
      "Tabulate VBE vs IB and plot graph.",
      "Find knee voltage from graph.",
      "Calculate input resistance from slope in active region.",
    ],
    program: `WORKED RECORD - Input characteristics of BJT using SEELab 3.0
Aim: Plot base current IB vs base-emitter voltage VBE at constant VCE.
Given / sample data: NPN transistor, VCE fixed at 5 V. Sample readings below.
Setup / materials: SEELab 3.0 module, NPN transistor (BC547 type), resistors, wires.

Observation table / canvas / readings:
  VBE (volt) | IB (microA)
  0.50       | 1
  0.60       | 5
  0.65       | 20
  0.70       | 80
  0.75       | 250
  0.80       | 600
  Graph: IB almost zero till 0.6 V, then rises fast like diode curve

Calculation / steps:
  1. Knee voltage is about 0.65-0.70 V, like a silicon diode.
  2. Input resistance ri = delta VBE / delta IB in active region.
  3. Between 0.70 and 0.75 V: delta V = 0.05 V, delta IB = 170 microA.
  4. ri = 0.05 / 0.000170 = 294 ohm approx.
  5. Base-emitter junction behaves as forward-biased diode.
Result: Input characteristic is diode-like; knee about 0.7 V; input resistance about 294 ohm.
Conclusion: BJT input side needs about 0.7 V before base current flows well.
Reflection / precaution: Do not exceed max IB; use series base resistor always.`,
    sampleInput: `NPN transistor, VCE fixed at 5 V. Sample readings below.`,
    sampleOutput: `Input characteristic is diode-like; knee about 0.7 V; input resistance about 294 ohm.`,
    explanation: [
      "Base-emitter junction is a PN junction, so curve is diode-like.",
      "Small VBE change gives large IB change after knee.",
      "Input resistance is slope-based: delta V divided by delta I.",
      "VCE is kept constant so only VBE effect is seen.",
    ],
  },
  "exploring-science:7": {
    language: "Worked record / observation format",
    algorithm: [
      "Fix IB = 20 microA; vary VCE in steps; note IC.",
      "Repeat for IB = 40 microA.",
      "Plot IC vs VCE curves for both IB values.",
      "Calculate beta = IC/IB in flat active region.",
      "Calculate output resistance from slope of flat part.",
    ],
    program: `WORKED RECORD - Output characteristics of BJT using SEELab 3.0
Aim: Plot collector current IC vs VCE for fixed base currents and find current gain beta.
Given / sample data: NPN transistor. Sample readings for IB = 20 microA and 40 microA.
Setup / materials: SEELab 3.0 module, NPN transistor, resistors, wires.

Observation table / canvas / readings:
  VCE (volt) | IC at IB=20uA (mA) | IC at IB=40uA (mA)
  0.5        | 1.8                | 3.4
  1.0        | 2.8                | 5.6
  2.0        | 3.0                | 6.0
  4.0        | 3.1                | 6.2
  6.0        | 3.2                | 6.4
  8.0        | 3.25               | 6.5
  Graph: IC rises fast, then almost flat (active region)

Calculation / steps:
  1. At VCE = 4 V, IB = 20 microA, IC = 3.1 mA.
  2. Beta = IC/IB = 3.1 mA / 20 microA = 155.
  3. At IB = 40 microA, IC = 6.2 mA, beta = 6.2/0.040 = 155. Same beta.
  4. Output resistance ro = delta VCE/delta IC between 4 and 8 V (IB=20uA).
  5. ro = 4 V / 0.15 mA = 26.7 kilo-ohm approx (high, good current source).
Result: Beta (current gain) about 155; output resistance about 26.7 kilo-ohm.
Conclusion: In active region IC depends mainly on IB, not on VCE; transistor amplifies.
Reflection / precaution: Keep IC and VCE within transistor ratings to avoid heating damage.`,
    sampleInput: `NPN transistor. Sample readings for IB = 20 microA and 40 microA.`,
    sampleOutput: `Beta (current gain) about 155; output resistance about 26.7 kilo-ohm.`,
    explanation: [
      "Beta tells how many times collector current is base current.",
      "Flat part is active region used for amplification.",
      "Steep part near zero VCE is saturation region (switch ON).",
      "High output resistance means IC stays steady like current source.",
    ],
  },
  "exploring-science:8": {
    language: "Worked record / observation format",
    algorithm: [
      "Measure photodiode reverse current in dark, room and bright light.",
      "Tabulate photocurrent vs light condition.",
      "For each LED, raise voltage slowly; note first-glow threshold V.",
      "Calculate h = eV lambda/c for each colour.",
      "Average h values and compare with standard value.",
    ],
    program: `WORKED RECORD - Photodiode IV characteristics and Planck's constant using SEELab 3.0
Aim: Study photodiode current with light and estimate Planck's constant from LED threshold voltages.
Given / sample data: Sample: photodiode reverse bias readings; LEDs red 650 nm, green 530 nm, blue 470 nm with threshold voltages below.
Setup / materials: SEELab 3.0 module, photodiode, LEDs of known wavelength, light source.

Observation table / canvas / readings:
  Photodiode: reverse voltage 2 V, dark current 0.02 microA
  With room light: 1.8 microA; with bright LED light: 6.5 microA
  LED colour | Wavelength (nm) | Threshold V (volt) | h = eV lambda/c
  Red        | 650             | 1.90               | 6.59 x 10^-34 J s
  Green      | 530             | 2.30               | 6.51 x 10^-34 J s
  Blue       | 470             | 2.65               | 6.65 x 10^-34 J s
  Mean h = 6.58 x 10^-34 J s; standard value 6.626 x 10^-34 J s

Calculation / steps:
  1. Photodiode: reverse current increases with light intensity (photocurrent).
  2. LED starts glowing when eV equals photon energy hc/lambda.
  3. So h = e x V_threshold x lambda / c.
  4. Red: h = 1.602e-19 x 1.90 x 650e-9 / 3e8 = 6.59 x 10^-34 J s.
  5. Mean of 3 LEDs = 6.58 x 10^-34; error vs standard about 0.7%.
Result: Photocurrent increases with light. Planck's constant approx 6.58 x 10^-34 J s (error 0.7%).
Conclusion: Light energy comes in photons E = hc/lambda; LED threshold measures it electrically.
Reflection / precaution: Note threshold voltage at first visible glow; room light affects judgement.`,
    sampleInput: `Sample: photodiode reverse bias readings; LEDs red 650 nm, green 530 nm, blue 470 nm with threshold voltages below.`,
    sampleOutput: `Photocurrent increases with light. Planck's constant approx 6.58 x 10^-34 J s (error 0.7%).`,
    explanation: [
      "Photodiode converts light into current in reverse bias.",
      "Shorter wavelength (blue) photon has more energy, needs higher V.",
      "Planck's constant connects photon energy and frequency: E = h f.",
      "Averaging 3 colours reduces threshold judgement error.",
    ],
  },
  "exploring-science:9": {
    language: "Worked record / observation format",
    algorithm: [
      "Measure LDR resistance in complete dark box.",
      "Measure in room light.",
      "Place each LED at fixed 5 cm distance; measure resistance.",
      "Tabulate and plot resistance for each condition.",
      "Conclude which colour LDR responds to most.",
    ],
    program: `WORKED RECORD - LDR characteristics using different LEDs
Aim: Measure LDR resistance under dark, room light and different colour LEDs.
Given / sample data: Sample: same LED distance 5 cm, same LED current, LDR voltage divider readings converted to resistance.
Setup / materials: LDR, red/green/blue/white LEDs, SEELab/multimeter, dark box.

Observation table / canvas / readings:
  Condition        | LDR resistance
  Complete dark    | 850 kilo-ohm
  Room light       | 12 kilo-ohm
  Red LED          | 3.5 kilo-ohm
  Blue LED         | 2.9 kilo-ohm
  Green LED        | 2.4 kilo-ohm
  White LED        | 1.8 kilo-ohm
  Graph: resistance falls sharply as light intensity increases

Calculation / steps:
  1. Dark to white LED: resistance falls 850k to 1.8k, about 470 times.
  2. Among colours at same setup, green LED gives lowest resistance.
  3. Reason: LDR material (CdS) is most sensitive near green-yellow light.
  4. White LED has all colours together, so total light is maximum.
  5. Voltage divider output changes with resistance: used in light sensors.
Result: LDR resistance decreases with light; most sensitive to green/white light in this setup.
Conclusion: LDR is a light-dependent resistor used in automatic street lights and alarms.
Reflection / precaution: Keep LED distance and current same for fair colour comparison.`,
    sampleInput: `Sample: same LED distance 5 cm, same LED current, LDR voltage divider readings converted to resistance.`,
    sampleOutput: `LDR resistance decreases with light; most sensitive to green/white light in this setup.`,
    explanation: [
      "LDR resistance is high in dark and low in bright light.",
      "Light creates free charge carriers in semiconductor material.",
      "Sensitivity depends on wavelength of light also.",
      "Same distance/current makes colour comparison fair.",
    ],
  },
  "exploring-science:10": {
    language: "Worked record / observation format",
    algorithm: [
      "Charge capacitor through known R; measure time constant tau in air.",
      "Calculate C0 = tau/R.",
      "Insert dielectric sheet fully between plates; measure tau again.",
      "Calculate C = tau/R; repeat 3 times and average.",
      "Find K = C/C0 and identify material range.",
    ],
    program: `WORKED RECORD - Dielectric constant using RC circuit
Aim: Find dielectric constant K of a material by comparing capacitance with and without dielectric.
Given / sample data: Sample: parallel plate capacitor, R = 100 kilo-ohm. Time constant without dielectric 0.20 ms, with dielectric sheet 0.90 ms.
Setup / materials: SEELab 3.0 / RC circuit, parallel plate capacitor, dielectric sheet, stopwatch/oscilloscope reading.

Observation table / canvas / readings:
  Condition          | tau = RC (ms) | C = tau/R
  Air (no dielectric)| 0.20          | 2.0 nF
  Air repeat         | 0.20          | 2.0 nF
  With dielectric    | 0.89          | 8.9 nF
  With dielectric    | 0.90          | 9.0 nF
  With dielectric    | 0.91          | 9.1 nF
  Mean C with dielectric = 9.0 nF; C0 (air) = 2.0 nF

Calculation / steps:
  1. C0 = tau0/R = 0.20 ms / 100 kilo-ohm = 2.0 nF.
  2. C = tau/R = 0.90 ms / 100 kilo-ohm = 9.0 nF.
  3. Dielectric constant K = C/C0 = 9.0/2.0 = 4.5.
  4. Material with K about 4.5 matches glass/mica type material range.
  5. Repeat readings spread 8.9-9.1 nF, so K = 4.5 +/- 0.1 approx.
Result: Dielectric constant K = 4.5 approx for the given sheet material.
Conclusion: Dielectric increases capacitance K times by polarising inside electric field.
Reflection / precaution: Keep plate distance same; only insert dielectric, else C changes by geometry.`,
    sampleInput: `Sample: parallel plate capacitor, R = 100 kilo-ohm. Time constant without dielectric 0.20 ms, with dielectric sheet 0.90 ms.`,
    sampleOutput: `Dielectric constant K = 4.5 approx for the given sheet material.`,
    explanation: [
      "Time constant tau = RC grows when capacitance grows.",
      "Dielectric constant K is ratio C with material to C with air.",
      "Higher K material stores more charge at same voltage.",
      "Plate area/distance must stay fixed for correct K.",
    ],
  },
  "exploring-science:11": {
    language: "Worked record / observation format",
    algorithm: [
      "Connect Zener in reverse bias with series resistor and load.",
      "Vary Vin from 6 to 14 V in steps; note Vout.",
      "Calculate total current and Zener current for each row.",
      "Plot Vout vs Vin; mark flat regulation region.",
      "Calculate output change and comment on regulation quality.",
    ],
    program: `WORKED RECORD - Zener diode voltage regulation using SEELab 3.0
Aim: Study Zener diode as voltage regulator: output stays near Vz when input changes.
Given / sample data: Sample: Zener Vz = 5.1 V, series resistor Rs = 220 ohm, load RL = 1 kilo-ohm.
Setup / materials: SEELab 3.0 module, Zener diode 5.1 V, resistors, wires.

Observation table / canvas / readings:
  Vin (volt) | Vout (volt) | Total current (mA) | Zener current (mA)
  6          | 4.92        | 4.9                | about 0 (not regulating)
  8          | 5.08        | 13.3               | 8.2
  10         | 5.12        | 22.2               | 17.1
  12         | 5.15        | 31.1               | 26.0
  14         | 5.18        | 40.1               | 34.9
  Load current IL = Vout/RL = about 5.1 mA in all regulating rows

Calculation / steps:
  1. Total current I = (Vin - Vout)/Rs. At Vin=10: (10-5.12)/220 = 22.2 mA.
  2. Zener current Iz = I - IL = 22.2 - 5.1 = 17.1 mA.
  3. Vin changes 8 to 14 V (6 V change), Vout changes only 5.08 to 5.18 V.
  4. Output change = 0.10 V, so regulation is good (about 98% steady).
  5. Below about 6 V input, Zener does not reach breakdown, no regulation.
Result: Output regulated near 5.1 V for Vin 8-14 V; Vout change only 0.10 V.
Conclusion: Zener diode in reverse breakdown holds voltage almost constant; extra voltage drops on Rs.
Reflection / precaution: Check Zener power: Vz x Iz must stay below rated power.`,
    sampleInput: `Sample: Zener Vz = 5.1 V, series resistor Rs = 220 ohm, load RL = 1 kilo-ohm.`,
    sampleOutput: `Output regulated near 5.1 V for Vin 8-14 V; Vout change only 0.10 V.`,
    explanation: [
      "Zener diode is made to work in reverse breakdown safely.",
      "Series resistor takes extra voltage and limits current.",
      "Load gets almost constant voltage Vz.",
      "Regulation fails if input is too low or load current too high.",
    ],
  },
  "exploring-science:12": {
    language: "Worked record / observation format",
    algorithm: [
      "Form air wedge with wire between two glass plates.",
      "Illuminate with sodium light; observe straight fringes.",
      "Measure distance for 20 fringes with travelling microscope.",
      "Calculate fringe width beta = distance/20.",
      "Use t = lambda L/(2 beta) to find thickness.",
    ],
    program: `WORKED RECORD - Thickness of given material using air wedge
Aim: Measure thickness of a thin wire/paper using air wedge interference fringes.
Given / sample data: Sample: sodium light lambda = 589 nm. Distance from contact edge to wire L = 50 mm. 20 fringes occupy 10.0 mm.
Setup / materials: Air wedge setup: two glass plates, thin wire, travelling microscope, sodium lamp.

Observation table / canvas / readings:
  Reading              | Value (sample)
  Microscope at fringe 1   | 2.10 mm
  Microscope at fringe 21  | 12.10 mm
  Distance for 20 fringes  | 10.0 mm
  Fringe width beta        | 10.0/20 = 0.50 mm
  Length of wedge L        | 50 mm
  Wavelength lambda        | 589 nm = 589 x 10^-6 mm
  Repeat beta readings: 0.49, 0.50, 0.51 mm; mean 0.50 mm

Calculation / steps:
  1. Air wedge thickness formula: t = lambda x L / (2 x beta).
  2. t = 589 x 10^-6 mm x 50 mm / (2 x 0.50 mm).
  3. t = 589 x 10^-6 x 50 = 0.02945 mm.
  4. t = 29.5 micrometre approx.
  5. Beta error 0.01 mm gives thickness error about 2%, i.e. +/- 0.6 micrometre.
Result: Thickness of wire/material = 29.5 +/- 0.6 micrometre approx.
Conclusion: Interference fringes measure very small thickness that scale cannot measure.
Reflection / precaution: Count fringes carefully; one fringe mistake changes beta and result.`,
    sampleInput: `Sample: sodium light lambda = 589 nm. Distance from contact edge to wire L = 50 mm. 20 fringes occupy 10.0 mm.`,
    sampleOutput: `Thickness of wire/material = 29.5 +/- 0.6 micrometre approx.`,
    explanation: [
      "Air wedge is thin air film of slowly increasing thickness.",
      "Bright/dark fringes form by interference of reflected light.",
      "Smaller fringe width means thicker wire (steeper wedge).",
      "Method measures micrometre thickness accurately.",
    ],
  },
  "constitution-ethics:1": {
    language: "Worked record / observation format",
    algorithm: [
      "Read Preamble and list its key values.",
      "Take one daily-life case and identify values involved.",
      "Discuss in group: who is affected, what is fair solution?",
      "Prepare chart: value, meaning, daily example.",
      "Write conclusion and one personal action point.",
    ],
    program: `WORKED RECORD - Preamble values in daily life - case discussion
Aim: Connect Preamble values (Justice, Liberty, Equality, Fraternity) with daily-life cases.
Given / sample data: Sample case: college canteen gives separate queue and higher price to one group of students.
Setup / materials: Copy of Preamble, case sheet, group discussion, chart paper.

Observation table / canvas / readings:
  Preamble value | Meaning in simple words | Daily-life example
  Sovereign      | India decides its own laws | Voting in elections
  Socialist      | Wealth shared fairly, no big gap | Subsidised bus pass for students
  Secular        | All religions equal before State | Holidays for all major festivals
  Democratic     | People choose their rulers | Class representative election
  Justice        | Fair treatment for all | Same canteen price for every student
  Liberty        | Freedom of thought and expression | Student magazine with rules
  Equality       | Equal status and opportunity | Same exam rules for all
  Fraternity     | Brotherhood, dignity of person | Helping a new student settle in

Calculation / steps:
  1. Read Preamble aloud; underline the 8 values in table.
  2. Case discussion: separate queue breaks Equality and Justice values.
  3. Group decision: same queue, same price; special help only for disability need.
  4. That special help is equity, supporting Justice, not breaking Equality.
  5. Write one daily action for each value in personal diary for a week.
Result: Case resolved using Equality + Justice; chart of 8 Preamble values with examples ready.
Conclusion: Preamble is not only for exams; it guides fair behaviour in daily life.
Reflection / precaution: Discuss respectfully; listen to opposite view before deciding.`,
    sampleInput: `Sample case: college canteen gives separate queue and higher price to one group of students.`,
    sampleOutput: `Case resolved using Equality + Justice; chart of 8 Preamble values with examples ready.`,
    explanation: [
      "Preamble is the introduction and soul of the Constitution.",
      "Justice, Liberty, Equality, Fraternity are its four main promises.",
      "Equality means same rules; equity means extra help where need is more.",
      "Fraternity keeps unity and dignity together in society.",
    ],
  },
  "constitution-ethics:2": {
    language: "Worked record / observation format",
    algorithm: [
      "Note Articles and number of Rights and Duties.",
      "Write 3 examples of each with Article numbers.",
      "Test 4 daily situations: right, duty, or both?",
      "Prepare neat comparison chart.",
      "Present chart and answer one question from class.",
    ],
    program: `WORKED RECORD - Fundamental Rights vs Fundamental Duties - chart work
Aim: Compare Fundamental Rights (Articles 12-35) with Fundamental Duties (Article 51A).
Given / sample data: Sample situations: speaking in debate, damaging college property, helping accident victim, littering campus.
Setup / materials: Constitution summary sheet, chart paper, markers.

Observation table / canvas / readings:
  Point            | Fundamental Rights          | Fundamental Duties
  Articles         | 12 to 35                    | 51A (Part IVA)
  Number           | 6 rights                    | 11 duties
  Nature           | Enforceable by courts       | Not directly enforceable
  Example          | Art 19: freedom of speech   | Respect Constitution and flag
  Example          | Art 21: right to life       | Protect environment, public property
  Example          | Art 14: equality before law | Develop scientific temper
  Balance line     | Rights protect citizen      | Duties remind citizen's role

Calculation / steps:
  1. List 6 Rights: equality, freedom, against exploitation, religion, culture/education, constitutional remedies.
  2. List sample Duties from Article 51A: respect Constitution, protect environment, safeguard public property.
  3. Situation check: debate speech = Right (Art 19) with duty to speak responsibly.
  4. Damaging college property breaks Duty; littering breaks environment duty.
  5. Conclusion line for chart: Rights and Duties are two sides of one coin.
Result: Comparison chart completed with Articles, examples and balance conclusion.
Conclusion: Citizen enjoys Rights and also performs Duties; both together make democracy strong.
Reflection / precaution: Freedom of speech is not unlimited; reasonable restrictions apply (Art 19(2)).`,
    sampleInput: `Sample situations: speaking in debate, damaging college property, helping accident victim, littering campus.`,
    sampleOutput: `Comparison chart completed with Articles, examples and balance conclusion.`,
    explanation: [
      "Fundamental Rights protect citizens from excess State power.",
      "Fundamental Duties were added by 42nd Amendment, 1976.",
      "Rights are justiciable; duties guide behaviour and laws.",
      "Article 21 right to life is the widest and most important right.",
    ],
  },
  "constitution-ethics:3": {
    language: "Worked record / observation format",
    algorithm: [
      "Read case and list all barriers faced by the person.",
      "Match each barrier to constitutional Article/value.",
      "Suggest practical solution for each barrier.",
      "Prioritise solutions by impact and cost.",
      "Present action plan with responsibility and timeline.",
    ],
    program: `WORKED RECORD - Social justice and inclusivity - case study
Aim: Study a social justice case and suggest inclusive solutions using constitutional provisions.
Given / sample data: Sample case: a wheelchair-using student cannot enter library because only stairs exist; class trip bus has no ramp.
Setup / materials: Case sheet, Articles list (14, 15, 16, 21, 46), group discussion.

Observation table / canvas / readings:
  Issue in case              | Constitutional link        | Inclusive solution
  No ramp to library         | Art 21 dignity, Art 14 equality | Build ramp + lift access
  Trip bus not accessible    | Art 15 no discrimination   | Book accessible bus
  Notes not in large print   | Art 21 education with dignity | Provide digital/large-print notes
  Classmates ignore student  | Fraternity (Preamble)      | Buddy system, sensitisation talk
  No reserved support        | Art 46 weaker sections     | Scholarship and assistive device support
  Exam hall on 3rd floor     | Equal opportunity          | Ground-floor exam room

Calculation / steps:
  1. Identify barriers: physical (stairs), information (print size), attitude (ignoring).
  2. Match each barrier with Article/value in table.
  3. Solutions cost check: ramp one-time cost vs daily exclusion of student.
  4. Group priority order: ramp first, exam room second, buddy system immediate.
  5. Write action plan with owner and time: admin, class teacher, students.
Result: Case study completed: 6 barriers matched with Articles and practical inclusive solutions.
Conclusion: Social justice means removing barriers so everyone can participate with dignity.
Reflection / precaution: Talk with the affected person first; do not assume their needs.`,
    sampleInput: `Sample case: a wheelchair-using student cannot enter library because only stairs exist; class trip bus has no ramp.`,
    sampleOutput: `Case study completed: 6 barriers matched with Articles and practical inclusive solutions.`,
    explanation: [
      "Social justice is a Preamble promise: justice social, economic, political.",
      "Inclusivity removes barriers instead of blaming the person.",
      "Article 46 directs State to promote weaker sections' interests.",
      "Small changes like ramp and large print create equal opportunity.",
    ],
  },
  "constitution-ethics:4": {
    language: "Worked record / observation format",
    algorithm: [
      "Read dilemma and list all stakeholders.",
      "List options with good and bad points in table.",
      "Check options against code of ethics values.",
      "Choose option protecting public/client interest lawfully.",
      "Present decision with reasons and safeguards.",
    ],
    program: `WORKED RECORD - Professional ethics dilemma - group discussion
Aim: Analyse a workplace ethics dilemma and decide right action with reasons.
Given / sample data: Sample dilemma: intern finds company is copying client data to personal drive; manager says 'ignore it, everyone does it'.
Setup / materials: Dilemma sheet, professional code of ethics summary, group discussion.

Observation table / canvas / readings:
  Option considered        | Good point              | Bad point / risk
  Ignore as manager said   | No conflict with boss   | Data theft continues, I become part of it
  Tell manager in writing  | Creates record          | Manager already refused verbally
  Report to ethics/HR cell | Proper channel, protected | May face team pressure
  Inform client directly   | Client warned fast      | Breaks company process, legal risk
  Resign silently          | Personal clean exit     | Problem remains for client
  Chosen option: report to ethics cell with facts, keep copy of report

Calculation / steps:
  1. Identify stakeholders: client, company, manager, intern, public trust.
  2. Values involved: honesty, confidentiality, loyalty vs public interest.
  3. Loyalty to manager cannot override duty to protect client data.
  4. Use whistle-blower/ethics channel; report facts only, no exaggeration.
  5. Keep personal record of dates; do not copy client data as 'proof'.
Result: Group decision: report through ethics channel with factual record; do not ignore or leak data.
Conclusion: Professional ethics means doing right action even when boss pressure exists.
Reflection / precaution: Never take confidential data home, even to prove wrongdoing.`,
    sampleInput: `Sample dilemma: intern finds company is copying client data to personal drive; manager says 'ignore it, everyone does it'.`,
    sampleOutput: `Group decision: report through ethics channel with factual record; do not ignore or leak data.`,
    explanation: [
      "Ethics dilemma is clash between two duties, here loyalty vs honesty.",
      "Confidentiality of client data is a core professional duty.",
      "Proper reporting channel protects both client and reporter.",
      "Short-term comfort (ignore) creates long-term legal and moral harm.",
    ],
  },
  "constitution-ethics:5": {
    language: "Worked record / observation format",
    algorithm: [
      "List democratic and anti-corruption institutions.",
      "Note role and constitutional/legal basis of each.",
      "Give one citizen-benefit example per institution.",
      "Show how institutions check each other in flow.",
      "Conclude with citizen's role against corruption.",
    ],
    program: `WORKED RECORD - Democratic institutions and anti-corruption - presentation
Aim: Present role of democratic institutions and anti-corruption bodies in India.
Given / sample data: Sample topic allocation: Parliament, Judiciary, Election Commission, CAG, Lokpal, CVC, RTI Act.
Setup / materials: Presentation slides/chart, Constitution articles list, one news example (generic).

Observation table / canvas / readings:
  Institution        | Main role                     | Anti-corruption link
  Parliament         | Makes laws, questions govt    | Debates, committees check spending
  Judiciary          | Protects rights, reviews laws | Punishes corruption through courts
  Election Commission| Free and fair elections       | Stops money/muscle power in polls
  CAG                | Audits govt accounts          | Reports waste and irregular spending
  Lokpal / Lokayukta | Ombudsman for corruption      | Inquires complaints against officials
  CVC               | Vigilance in central govt     | Advises on corruption cases
  RTI Act 2005       | Citizen asks govt information | Transparency reduces hidden corruption

Calculation / steps:
  1. Divide institutions among group members; each prepares 1 slide.
  2. For each: role, one Article/Act, one real-life benefit to citizen.
  3. Example flow: CAG report -> Parliament discussion -> court/agency action.
  4. Citizen role: vote, use RTI, report bribe demand, pay taxes honestly.
  5. End presentation with one line: strong institutions + alert citizens = less corruption.
Result: Presentation completed covering 7 institutions with roles and anti-corruption links.
Conclusion: Democracy works when institutions check each other and citizens stay alert.
Reflection / precaution: Use verified sources for facts; avoid naming persons in unproven cases.`,
    sampleInput: `Sample topic allocation: Parliament, Judiciary, Election Commission, CAG, Lokpal, CVC, RTI Act.`,
    sampleOutput: `Presentation completed covering 7 institutions with roles and anti-corruption links.`,
    explanation: [
      "Separation of powers prevents one organ becoming too powerful.",
      "CAG is called guardian of public purse.",
      "RTI makes government answerable to common citizen.",
      "Lokpal inquires corruption complaints against public functionaries.",
    ],
  },
  "yoga-wellbeing:1": {
    language: "Worked record / observation format",
    algorithm: [
      "Warm up wrists, neck and shoulders gently.",
      "Come to hands-and-knees tabletop position.",
      "Inhale arch, exhale round, moving with breath.",
      "Complete 10 slow rounds without forcing.",
      "Rest and note breath rate and mind state.",
    ],
    program: `WORKED RECORD - Breath awareness and mindfulness in Marjalaswasa practice
Aim: Practice gentle spinal movement with breath and observe breath awareness and mindfulness.
Given / sample data: Sample practice: 10 rounds, inhale arch back (cow), exhale round back (cat), on hands and knees.
Setup / materials: Yoga mat, quiet room, empty stomach, comfortable clothes.

Observation table / canvas / readings:
  Observation            | Before practice | After practice (sample)
  Breath rate            | 16 /min         | 12 /min
  Breath depth           | shallow, chest  | deeper, belly moves
  Back stiffness (1-10)  | 6               | 3
  Mind focus             | distracted      | calmer, aware of breath
  Rounds completed       | -               | 10 slow rounds
  Pain during practice   | -               | none, mild stretch only

Calculation / steps:
  1. Warm up wrists and neck gently for 2 minutes.
  2. Hands under shoulders, knees under hips; spine neutral.
  3. Inhale: lift head and tailbone, belly down (gentle arch).
  4. Exhale: round back up, chin towards chest. Move with breath only.
  5. 10 rounds slow; then sit, observe natural breath for 1 minute.
Result: 10 rounds completed; breath slower (16 to 12/min), back stiffness reduced 6 to 3.
Conclusion: Breath-linked spinal movement improves awareness and releases back stiffness.
Reflection / precaution: Stop if wrist/knee pain; use folded towel under knees.`,
    sampleInput: `Sample practice: 10 rounds, inhale arch back (cow), exhale round back (cat), on hands and knees.`,
    sampleOutput: `10 rounds completed; breath slower (16 to 12/min), back stiffness reduced 6 to 3.`,
    explanation: [
      "Marjalaswasa-type movement mobilises spine segment by segment.",
      "Breath awareness means watching breath without controlling forcefully.",
      "Slow movement with breath calms nervous system.",
      "Mindfulness improves when attention stays on body sensation.",
    ],
  },
  "yoga-wellbeing:2": {
    language: "Worked record / observation format",
    algorithm: [
      "Stand with feet shoulder-width, hold opposite earlobes.",
      "Inhale squat down slowly with straight back.",
      "Exhale stand up; repeat for 14 rounds.",
      "Rest standing, observe breath and alertness.",
      "Record before/after focus observation.",
    ],
    program: `WORKED RECORD - Cognitive function and energy flow in Super Brain Yoga practice
Aim: Practice Super Brain Yoga squats with earlobe hold and observe focus and energy.
Given / sample data: Sample practice: 14 squats, left hand to right earlobe, right hand to left earlobe, thumbs front.
Setup / materials: Yoga mat, clear space, water bottle.

Observation table / canvas / readings:
  Observation             | Before | After (sample)
  Alertness (1-10)        | 5      | 8
  Memory test: 7 words    | recalled 4 | recalled 6 (after 5 min gap)
  Body energy feeling     | dull   | warm, active
  Squats completed        | -      | 14, slow and steady
  Balance during squat    | -      | steady, heels down
  Breathing               | normal | deeper after practice

Calculation / steps:
  1. Stand straight, cross arms and hold opposite earlobes gently.
  2. Inhale and squat down slowly, back straight, knees over toes.
  3. Exhale and stand up slowly. That is one round.
  4. Complete 14 rounds at steady pace; rest if dizzy.
  5. Sit quietly 1 minute; repeat memory/attention self-test.
Result: 14 squats completed; alertness improved 5 to 8 in sample self-rating.
Conclusion: Combined squat, cross-arm hold and breathing refreshes body and attention.
Reflection / precaution: Avoid if knee injury; squat only half depth if needed.`,
    sampleInput: `Sample practice: 14 squats, left hand to right earlobe, right hand to left earlobe, thumbs front.`,
    sampleOutput: `14 squats completed; alertness improved 5 to 8 in sample self-rating.`,
    explanation: [
      "Cross-body arm position engages both sides of body together.",
      "Squats increase blood flow to legs and brain.",
      "Slow rhythm with breath avoids dizziness.",
      "Self-rating is observation, not a medical measurement.",
    ],
  },
  "yoga-wellbeing:3": {
    language: "Worked record / observation format",
    algorithm: [
      "Warm up and learn 12-step sequence slowly.",
      "Practice rounds matching breath with movement.",
      "Increase rounds gradually as stamina allows.",
      "Rest in Shavasana after practice.",
      "Record pulse, flexibility and energy observations.",
    ],
    program: `WORKED RECORD - Physical abilities and breath awareness in Suryanamaskara practice
Aim: Practice Suryanamaskara rounds and observe stamina, flexibility and breath.
Given / sample data: Sample practice: 6 rounds (each round 12 steps, right leg first then left), moderate pace.
Setup / materials: Yoga mat, empty stomach (morning), water after practice.

Observation table / canvas / readings:
  Observation              | Before | After 6 rounds (sample)
  Pulse rate               | 72 /min| 108 /min, back to 80 in 3 min
  Forward bend reach       | mid-shin | fingertips near floor
  Breath awareness         | irregular | matched with each step
  Sweating / warmth        | none   | mild sweat, body warm
  Energy level (1-10)      | 5      | 8
  Mistakes in sequence     | round 1: 2 | round 6: 0

Calculation / steps:
  1. Warm up joints 3 minutes; stand in prayer position.
  2. Follow 12 steps: prayer, raise arms, forward bend, lunge, plank,
  3. eight-point touch, cobra, mountain, lunge, forward bend, raise, prayer.
  4. Inhale on opening steps, exhale on folding steps; do not hold breath.
  5. Complete 6 rounds; rest in Shavasana 2 minutes; note pulse recovery.
Result: 6 rounds completed with correct sequence; flexibility and energy improved in sample.
Conclusion: Suryanamaskara is full-body exercise linking movement, breath and focus.
Reflection / precaution: Beginners start with 2-4 rounds; avoid on full stomach or back injury.`,
    sampleInput: `Sample practice: 6 rounds (each round 12 steps, right leg first then left), moderate pace.`,
    sampleOutput: `6 rounds completed with correct sequence; flexibility and energy improved in sample.`,
    explanation: [
      "Suryanamaskara stretches and strengthens almost all muscle groups.",
      "Breath-step coordination builds concentration.",
      "Pulse recovery time shows fitness improvement over weeks.",
      "Regular practice improves stamina and flexibility together.",
    ],
  },
  "yoga-wellbeing:4": {
    language: "Worked record / observation format",
    algorithm: [
      "Lie prone with palms under shoulders.",
      "Inhale lift chest with back strength, elbows soft.",
      "Hold 20 seconds with steady breathing.",
      "Lower slowly and rest; repeat 3 rounds.",
      "Note back, chest and mood observations.",
    ],
    program: `WORKED RECORD - Physical abilities and psychological well-being in Bhujangasana practice
Aim: Practice Bhujangasana (cobra pose) and observe back strength, chest opening and mood.
Given / sample data: Sample practice: 3 holds of 20 seconds, prone position, palms under shoulders.
Setup / materials: Yoga mat, folded blanket under hips if needed.

Observation table / canvas / readings:
  Observation              | Before | After (sample)
  Chest openness feeling   | tight  | open, deeper breath
  Lower back sensation     | stiff  | mild stretch, no pain
  Hold time                | -      | 20 sec x 3 rounds
  Mood / confidence (1-10) | 5      | 7
  Shoulder position        | rounded| rolled back and down
  Breath during hold       | -      | slow, steady

Calculation / steps:
  1. Lie on stomach, legs straight, tops of feet on mat.
  2. Palms under shoulders, elbows close to body.
  3. Inhale, lift chest using back muscles; arms support lightly.
  4. Look forward, shoulders away from ears; hold 20 seconds breathing.
  5. Exhale, lower down slowly; rest forehead on hands; repeat 3 times.
Result: 3 holds of 20 sec completed; chest open, mood rating improved 5 to 7 in sample.
Conclusion: Bhujangasana strengthens back and opens chest, supporting upright posture and mood.
Reflection / precaution: Do not force full arm straightening; stop if sharp lower-back pain.`,
    sampleInput: `Sample practice: 3 holds of 20 seconds, prone position, palms under shoulders.`,
    sampleOutput: `3 holds of 20 sec completed; chest open, mood rating improved 5 to 7 in sample.`,
    explanation: [
      "Cobra pose counters long sitting and rounded shoulders.",
      "Back muscles work; arms only assist.",
      "Chest opening allows deeper breathing.",
      "Gentle backbend can feel energising when done safely.",
    ],
  },
  "yoga-wellbeing:5": {
    language: "Worked record / observation format",
    algorithm: [
      "Stand tall near wall; fix gaze point.",
      "Place foot on calf/thigh, palms in prayer.",
      "Hold with steady breath; note balance time.",
      "Repeat 3 trials on each leg.",
      "Record times and compare both sides.",
    ],
    program: `WORKED RECORD - Balance and stability in Vrikshasana practice
Aim: Practice Vrikshasana (tree pose) and measure balance time on each leg.
Given / sample data: Sample practice: foot on inner thigh/calf (not on knee), hands in prayer, gaze fixed point.
Setup / materials: Yoga mat, wall nearby for support, fixed gaze point.

Observation table / canvas / readings:
  Trial | Right leg balance | Left leg balance
  1     | 18 sec            | 12 sec
  2     | 25 sec            | 20 sec
  3     | 32 sec            | 27 sec
  Support used: fingertip on wall in trial 1 only
  Breath: steady in trials 2-3, held breath in trial 1 (corrected)
  Wobble reduced when gaze fixed on one point

Calculation / steps:
  1. Stand tall, shift weight to right leg, place left foot on right calf/thigh.
  2. Join palms at chest; fix gaze on one still point ahead.
  3. Breathe slowly; hold till balance lost; note time.
  4. Repeat 3 trials each leg; use wall support only if needed.
  5. Compare right vs left; weaker side gets one extra practice round.
Result: Balance improved across trials: right 18 to 32 sec, left 12 to 27 sec in sample.
Conclusion: Fixed gaze, steady breath and strong standing leg improve balance and stability.
Reflection / precaution: Never place foot directly on knee joint; use calf or thigh.`,
    sampleInput: `Sample practice: foot on inner thigh/calf (not on knee), hands in prayer, gaze fixed point.`,
    sampleOutput: `Balance improved across trials: right 18 to 32 sec, left 12 to 27 sec in sample.`,
    explanation: [
      "Balance needs leg strength, core stability and concentration.",
      "Fixed gaze (drishti) reduces wobbling greatly.",
      "Left-right difference is normal; practice weaker side more.",
      "Steady breathing prevents body stiffness during hold.",
    ],
  },
  "yoga-wellbeing:6": {
    language: "Worked record / observation format",
    algorithm: [
      "Sit tall with legs folded to one side.",
      "Inhale lengthen, exhale twist to opposite side.",
      "Hold 30 seconds with steady breath.",
      "Release slowly; repeat on other side.",
      "Note twist range and stiffness change.",
    ],
    program: `WORKED RECORD - Twisting and spinal flexibility in Bharadwajasana practice
Aim: Practice Bharadwajasana seated twist and observe spinal flexibility and digestion feeling.
Given / sample data: Sample practice: seated, legs folded to one side, twist to opposite side, 30 sec each side x 2.
Setup / materials: Yoga mat, cushion under hips if knees pain.

Observation table / canvas / readings:
  Observation               | Right twist | Left twist (sample)
  Twist range (approx)      | 45 degrees  | 40 degrees
  Hold time                 | 30 sec      | 30 sec
  Spine length feeling      | tall        | tall
  Abdomen sensation         | gentle squeeze | gentle squeeze
  Breath in twist           | slow, full  | slow, full
  Stiffness after practice  | reduced     | reduced

Calculation / steps:
  1. Sit with legs folded to right side, spine tall, sit bones grounded.
  2. Inhale lengthen spine; exhale twist torso to left.
  3. One hand behind back, other hand on opposite knee for support.
  4. Hold 30 seconds breathing; look over shoulder gently.
  5. Return to centre, change leg side, twist opposite; repeat twice.
Result: Both-side twists held 30 sec; spinal stiffness reduced in sample observation.
Conclusion: Seated twist improves spinal rotation flexibility and massages abdominal region gently.
Reflection / precaution: Twist from waist, not by forcing neck; avoid after heavy meal.`,
    sampleInput: `Sample practice: seated, legs folded to one side, twist to opposite side, 30 sec each side x 2.`,
    sampleOutput: `Both-side twists held 30 sec; spinal stiffness reduced in sample observation.`,
    explanation: [
      "Twisting rotates spine and stretches back muscles.",
      "Lengthen first, then twist: protects lower back.",
      "Both sides must be practiced equally.",
      "Breath in twist helps release stiffness gradually.",
    ],
  },
  "yoga-wellbeing:7": {
    language: "Worked record / observation format",
    algorithm: [
      "Stand wide, turn front foot out.",
      "Extend arms horizontal, lengthen spine.",
      "Bend sideways from hip, hand to shin/block.",
      "Hold 30 seconds, chest open, breath steady.",
      "Repeat other side; check alignment points.",
    ],
    program: `WORKED RECORD - Strength and alignment in Trikonasana practice
Aim: Practice Trikonasana (triangle pose) with correct alignment and observe strength and stretch.
Given / sample data: Sample practice: feet 3 feet apart, right foot out, hold 30 sec each side x 2 rounds.
Setup / materials: Yoga mat, wall behind for alignment check, block/book under hand if needed.

Observation table / canvas / readings:
  Alignment check           | Right side | Left side (sample)
  Front knee                | straight, not locked | straight
  Lower hand position       | on shin    | on shin
  Upper arm                 | vertical up| vertical up
  Chest opening             | facing front | facing front
  Hold time                 | 30 sec     | 30 sec
  Stretch sensation         | side waist + hamstring | same, mild

Calculation / steps:
  1. Stand feet wide; turn right foot out 90 deg, left foot slightly in.
  2. Inhale arms horizontal; exhale bend sideways from hip, not waist collapse.
  3. Right hand to shin/block, left arm up; chest open to front.
  4. Look up at left hand if neck comfortable; hold 30 sec breathing.
  5. Inhale come up; repeat left side; 2 rounds total.
Result: Trikonasana held 30 sec each side with correct alignment in sample practice.
Conclusion: Triangle pose builds leg strength and stretches side body and hamstrings.
Reflection / precaution: Use block under hand; reaching floor is not compulsory.`,
    sampleInput: `Sample practice: feet 3 feet apart, right foot out, hold 30 sec each side x 2 rounds.`,
    sampleOutput: `Trikonasana held 30 sec each side with correct alignment in sample practice.`,
    explanation: [
      "Alignment means joints stacked safely in one plane.",
      "Legs stay strong and straight; bend comes from hip.",
      "Side stretch improves breathing space in ribs.",
      "Block support keeps pose correct for beginners.",
    ],
  },
  "yoga-wellbeing:8": {
    language: "Worked record / observation format",
    algorithm: [
      "Kneel tall, hands support lower back.",
      "Lift chest, then lean back slowly to heels if possible.",
      "Hold 15 seconds breathing steadily.",
      "Come up slowly with hand support.",
      "Rest in child pose; note body and emotional state.",
    ],
    program: `WORKED RECORD - Back bending and emotional release in Ushtrasana practice
Aim: Practice Ushtrasana (camel pose) safely and observe backbend, chest opening and emotional state.
Given / sample data: Sample practice: kneeling, hands on lower back first, then heels if comfortable, 15 sec x 2 rounds.
Setup / materials: Yoga mat, folded blanket under knees, partner/teacher supervision.

Observation table / canvas / readings:
  Observation               | Before | After (sample)
  Chest / throat openness   | closed feeling | open, deep breath
  Front body stretch        | -      | thighs, abdomen, chest stretch
  Hold time                 | -      | 15 sec x 2 rounds
  Emotional state (1-10 calm)| 5     | 7, felt release after rest
  Dizziness                 | -      | none; came up slowly
  Lower back pain           | -      | none, only stretch

Calculation / steps:
  1. Kneel with knees hip-width, thighs vertical, blanket under knees.
  2. Hands on lower back, fingers down; lift chest up first.
  3. Inhale lengthen; exhale lean back slowly, hands to heels if reachable.
  4. Keep hips over knees; head back only if neck comfortable; hold 15 sec.
  5. Hands back to lower back, inhale come up slowly; rest in child pose.
Result: Ushtrasana held 15 sec twice safely; chest open, calm rating improved in sample.
Conclusion: Deep backbend opens front body; emotional release feeling is common and normal.
Reflection / precaution: Avoid with neck/back injury or high BP; never drop head suddenly.`,
    sampleInput: `Sample practice: kneeling, hands on lower back first, then heels if comfortable, 15 sec x 2 rounds.`,
    sampleOutput: `Ushtrasana held 15 sec twice safely; chest open, calm rating improved in sample.`,
    explanation: [
      "Camel pose is strong backbend; preparation and exit matter.",
      "Hips stay forward over knees to protect lower back.",
      "Chest opening can bring emotional release sensation.",
      "Child pose after backbend balances spine safely.",
    ],
  },
  "yoga-wellbeing:9": {
    language: "Worked record / observation format",
    algorithm: [
      "Lie prone, arms beside body, legs straight.",
      "Lift one leg at a time with control.",
      "Progress to both legs lift for short hold.",
      "Rest between rounds in relaxed prone position.",
      "Record hold time and strength observation.",
    ],
    program: `WORKED RECORD - Strengthening lower back and legs in Shalabhasana practice
Aim: Practice Shalabhasana (locust pose) and observe lower back and leg strength.
Given / sample data: Sample practice: prone, lift one leg then both legs, 10 sec holds x 3 rounds.
Setup / materials: Yoga mat, folded blanket under hips if needed.

Observation table / canvas / readings:
  Observation               | Round 1 | Round 3 (sample)
  Single leg lift height    | 15 cm   | 20 cm
  Both legs hold time       | 6 sec   | 10 sec
  Lower back effort         | high    | moderate, controlled
  Breath during hold        | held (corrected) | slow exhale
  Glute/leg activation      | mild    | strong, steady
  Pain                     | none    | none, muscle effort only

Calculation / steps:
  1. Lie on stomach, chin/forehead down, arms beside body palms down.
  2. Inhale lift right leg straight from hip; hold 5 sec; lower slowly.
  3. Repeat left leg; note lift height and control.
  4. Then lift both legs together for 10 sec if comfortable.
  5. Rest fully between rounds; complete 3 rounds; relax in Makarasana.
Result: Both-leg hold improved 6 to 10 sec across rounds in sample; no pain reported.
Conclusion: Shalabhasana strengthens lower back, glutes and legs, supporting spine health.
Reflection / precaution: Lift from hip/glute, not by bending knee; stop if back pain sharp.`,
    sampleInput: `Sample practice: prone, lift one leg then both legs, 10 sec holds x 3 rounds.`,
    sampleOutput: `Both-leg hold improved 6 to 10 sec across rounds in sample; no pain reported.`,
    explanation: [
      "Locust pose strengthens posterior chain: back, glutes, hamstrings.",
      "Small lift with control is better than high lift with pain.",
      "Breathing out during effort protects lower back.",
      "Strong lower back supports posture in sitting and lifting.",
    ],
  },
};
