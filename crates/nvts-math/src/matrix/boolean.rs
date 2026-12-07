use crate::MatrixError;

/// A row-major Boolean matrix backed by Rust's contiguous row-major `Vec<bool>` storage.
///
/// This type is suitable for finite relation matrices and other Boolean
/// operations. It is not a numeric transformation matrix or an image buffer.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BooleanMatrix {
    rows: usize,
    columns: usize,
    values: Vec<bool>,
}

impl BooleanMatrix {
    /// Creates a matrix initialized to `false`.
    pub fn new(rows: usize, columns: usize) -> Result<Self, MatrixError> {
        Self::filled(rows, columns, false)
    }

    /// Creates a matrix initialized with the supplied Boolean value.
    pub fn filled(rows: usize, columns: usize, value: bool) -> Result<Self, MatrixError> {
        let length = checked_element_count(rows, columns)?;
        let mut values = Vec::new();
        values
            .try_reserve_exact(length)
            .map_err(|_| MatrixError::AllocationFailed { elements: length })?;
        values.resize(length, value);

        Ok(Self {
            rows,
            columns,
            values,
        })
    }

    /// Creates a matrix from row-major values.
    pub fn from_row_major(
        rows: usize,
        columns: usize,
        values: Vec<bool>,
    ) -> Result<Self, MatrixError> {
        let expected = checked_element_count(rows, columns)?;
        if values.len() != expected {
            return Err(MatrixError::DataLengthMismatch {
                expected,
                actual: values.len(),
            });
        }

        Ok(Self {
            rows,
            columns,
            values,
        })
    }

    /// Returns the number of rows.
    pub const fn rows(&self) -> usize {
        self.rows
    }

    /// Returns the number of columns.
    pub const fn columns(&self) -> usize {
        self.columns
    }

    /// Returns the matrix values in row-major order.
    pub fn as_row_major_slice(&self) -> &[bool] {
        &self.values
    }

    /// Returns the value at `(row, column)`.
    pub fn get(&self, row: usize, column: usize) -> Result<bool, MatrixError> {
        let index = self.checked_index(row, column)?;
        Ok(self.values[index])
    }

    /// Updates the value at `(row, column)`.
    pub fn set(
        &mut self,
        row: usize,
        column: usize,
        value: bool,
    ) -> Result<(), MatrixError> {
        let index = self.checked_index(row, column)?;
        self.values[index] = value;
        Ok(())
    }

    /// Returns the transposed matrix.
    pub fn transpose(&self) -> Result<Self, MatrixError> {
        let mut transposed = Self::new(self.columns, self.rows)?;

        for row in 0..self.rows {
            for column in 0..self.columns {
                let source_index = row * self.columns + column;
                let target_index = column * self.rows + row;
                transposed.values[target_index] = self.values[source_index];
            }
        }

        Ok(transposed)
    }

    /// Returns the element-wise Boolean union (`OR`).
    pub fn union(&self, other: &Self) -> Result<Self, MatrixError> {
        self.combine(other, |left, right| left || right)
    }

    /// Returns the element-wise Boolean intersection (`AND`).
    pub fn intersection(&self, other: &Self) -> Result<Self, MatrixError> {
        self.combine(other, |left, right| left && right)
    }

    /// Returns the element-wise Boolean complement (`NOT`).
    pub fn complement(&self) -> Result<Self, MatrixError> {
        let mut result = Self::new(self.rows, self.columns)?;

        for (index, value) in self.values.iter().enumerate() {
            result.values[index] = !value;
        }

        Ok(result)
    }

    /// Computes the Boolean matrix product using `OR` and `AND`.
    pub fn boolean_product(&self, other: &Self) -> Result<Self, MatrixError> {
        if self.columns != other.rows {
            return Err(MatrixError::DimensionMismatch {
                left_rows: self.rows,
                left_columns: self.columns,
                right_rows: other.rows,
                right_columns: other.columns,
            });
        }

        let mut product = Self::new(self.rows, other.columns)?;

        for row in 0..self.rows {
            for inner in 0..self.columns {
                let left_index = row * self.columns + inner;
                if !self.values[left_index] {
                    continue;
                }

                for column in 0..other.columns {
                    let right_index = inner * other.columns + column;
                    if other.values[right_index] {
                        let product_index = row * other.columns + column;
                        product.values[product_index] = true;
                    }
                }
            }
        }

        Ok(product)
    }

    /// Returns `true` when every `true` element in `self` is also `true` in `other`.
    pub fn is_subset_of(&self, other: &Self) -> Result<bool, MatrixError> {
        self.ensure_same_dimensions(other)?;
        Ok(self
            .values
            .iter()
            .zip(other.values.iter())
            .all(|(left, right)| !*left || *right))
    }

    fn combine<F>(&self, other: &Self, operation: F) -> Result<Self, MatrixError>
    where
        F: Fn(bool, bool) -> bool,
    {
        self.ensure_same_dimensions(other)?;
        let mut result = Self::new(self.rows, self.columns)?;

        for index in 0..self.values.len() {
            result.values[index] = operation(self.values[index], other.values[index]);
        }

        Ok(result)
    }

    fn checked_index(&self, row: usize, column: usize) -> Result<usize, MatrixError> {
        if row >= self.rows || column >= self.columns {
            return Err(MatrixError::IndexOutOfBounds {
                row,
                column,
                rows: self.rows,
                columns: self.columns,
            });
        }

        Ok(row * self.columns + column)
    }

    fn ensure_same_dimensions(&self, other: &Self) -> Result<(), MatrixError> {
        if self.rows == other.rows && self.columns == other.columns {
            return Ok(());
        }

        Err(MatrixError::DimensionMismatch {
            left_rows: self.rows,
            left_columns: self.columns,
            right_rows: other.rows,
            right_columns: other.columns,
        })
    }
}

fn checked_element_count(rows: usize, columns: usize) -> Result<usize, MatrixError> {
    rows.checked_mul(columns)
        .ok_or(MatrixError::DimensionOverflow { rows, columns })
}
