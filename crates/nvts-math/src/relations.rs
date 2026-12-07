use crate::{BooleanMatrix, MatrixError};

/// The six standard properties commonly evaluated for a finite binary relation.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct RelationProperties {
    pub reflexive: bool,
    pub irreflexive: bool,
    pub symmetric: bool,
    pub antisymmetric: bool,
    pub asymmetric: bool,
    pub transitive: bool,
}

impl RelationProperties {
    /// Evaluates all supported relation properties for a square Boolean matrix.
    pub fn analyze(matrix: &BooleanMatrix) -> Result<Self, MatrixError> {
        ensure_square(matrix)?;

        Ok(Self {
            reflexive: is_reflexive(matrix)?,
            irreflexive: is_irreflexive(matrix)?,
            symmetric: is_symmetric(matrix)?,
            antisymmetric: is_antisymmetric(matrix)?,
            asymmetric: is_asymmetric(matrix)?,
            transitive: is_transitive(matrix)?,
        })
    }
}

/// A relation is reflexive when every diagonal element is `true`.
pub fn is_reflexive(matrix: &BooleanMatrix) -> Result<bool, MatrixError> {
    ensure_square(matrix)?;

    for index in 0..matrix.rows() {
        if !matrix.get(index, index)? {
            return Ok(false);
        }
    }

    Ok(true)
}

/// A relation is irreflexive when every diagonal element is `false`.
pub fn is_irreflexive(matrix: &BooleanMatrix) -> Result<bool, MatrixError> {
    ensure_square(matrix)?;

    for index in 0..matrix.rows() {
        if matrix.get(index, index)? {
            return Ok(false);
        }
    }

    Ok(true)
}

/// A relation is symmetric when it equals its transpose.
pub fn is_symmetric(matrix: &BooleanMatrix) -> Result<bool, MatrixError> {
    ensure_square(matrix)?;
    Ok(matrix == &matrix.transpose()?)
}

/// A relation is antisymmetric when no distinct pair is related in both directions.
pub fn is_antisymmetric(matrix: &BooleanMatrix) -> Result<bool, MatrixError> {
    ensure_square(matrix)?;

    for row in 0..matrix.rows() {
        for column in (row + 1)..matrix.columns() {
            if matrix.get(row, column)? && matrix.get(column, row)? {
                return Ok(false);
            }
        }
    }

    Ok(true)
}

/// A relation is asymmetric when it is irreflexive and has no reverse pair.
pub fn is_asymmetric(matrix: &BooleanMatrix) -> Result<bool, MatrixError> {
    ensure_square(matrix)?;

    for row in 0..matrix.rows() {
        if matrix.get(row, row)? {
            return Ok(false);
        }

        for column in (row + 1)..matrix.columns() {
            if matrix.get(row, column)? && matrix.get(column, row)? {
                return Ok(false);
            }
        }
    }

    Ok(true)
}

/// A relation is transitive when its Boolean square is a subset of itself.
pub fn is_transitive(matrix: &BooleanMatrix) -> Result<bool, MatrixError> {
    ensure_square(matrix)?;
    let composed = matrix.boolean_product(matrix)?;
    composed.is_subset_of(matrix)
}

fn ensure_square(matrix: &BooleanMatrix) -> Result<(), MatrixError> {
    if matrix.rows() == matrix.columns() {
        return Ok(());
    }

    Err(MatrixError::RelationRequiresSquareMatrix {
        rows: matrix.rows(),
        columns: matrix.columns(),
    })
}
