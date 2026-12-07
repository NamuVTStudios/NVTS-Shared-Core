//! Reusable mathematical primitives for NVTS applications.
//!
//! The initial public surface focuses on Boolean matrices and finite relations.
//! Numeric linear algebra, transformations, grids, volumes, and convolution are
//! intentionally kept as separate future modules with domain-specific contracts.
#![forbid(unsafe_code)]

mod error;
pub mod matrix;
pub mod relations;

pub use error::MatrixError;
pub use matrix::BooleanMatrix;
pub use relations::RelationProperties;
