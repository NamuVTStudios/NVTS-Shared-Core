use std::fmt::{Display, Formatter};

/// Errors returned by matrix construction and operations.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum MatrixError {
    /// The requested matrix dimensions overflow `usize` when multiplied.
    DimensionOverflow {
        rows: usize,
        columns: usize,
    },
    /// The supplied row-major data does not match the requested dimensions.
    DataLengthMismatch {
        expected: usize,
        actual: usize,
    },
    /// An element access is outside the matrix bounds.
    IndexOutOfBounds {
        row: usize,
        column: usize,
        rows: usize,
        columns: usize,
    },
    /// Two matrices have incompatible dimensions for the requested operation.
    DimensionMismatch {
        left_rows: usize,
        left_columns: usize,
        right_rows: usize,
        right_columns: usize,
    },
    /// A relation property was requested for a non-square matrix.
    RelationRequiresSquareMatrix {
        rows: usize,
        columns: usize,
    },
    /// The requested matrix allocation could not be reserved.
    AllocationFailed {
        elements: usize,
    },
}

impl Display for MatrixError {
    fn fmt(&self, formatter: &mut Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::DimensionOverflow { rows, columns } => write!(
                formatter,
                "matrix dimensions overflow: {rows} rows by {columns} columns"
            ),
            Self::DataLengthMismatch { expected, actual } => write!(
                formatter,
                "matrix data length mismatch: expected {expected}, got {actual}"
            ),
            Self::IndexOutOfBounds {
                row,
                column,
                rows,
                columns,
            } => write!(
                formatter,
                "matrix index ({row}, {column}) is outside {rows} rows by {columns} columns"
            ),
            Self::DimensionMismatch {
                left_rows,
                left_columns,
                right_rows,
                right_columns,
            } => write!(
                formatter,
                "incompatible matrix dimensions: {left_rows}x{left_columns} and {right_rows}x{right_columns}"
            ),
            Self::RelationRequiresSquareMatrix { rows, columns } => write!(
                formatter,
                "relation properties require a square matrix, got {rows}x{columns}"
            ),
            Self::AllocationFailed { elements } => write!(
                formatter,
                "could not allocate matrix storage for {elements} elements"
            ),
        }
    }
}

impl std::error::Error for MatrixError {}
