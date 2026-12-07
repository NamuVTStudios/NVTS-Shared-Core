use nvts_math::relations::{
    is_antisymmetric, is_asymmetric, is_irreflexive, is_reflexive, is_symmetric, is_transitive,
};
use nvts_math::{BooleanMatrix, MatrixError, RelationProperties};

fn matrix(rows: usize, columns: usize, values: &[bool]) -> BooleanMatrix {
    BooleanMatrix::from_row_major(rows, columns, values.to_vec()).expect("valid test matrix")
}

#[test]
fn construction_validates_row_major_data_length() {
    let result = BooleanMatrix::from_row_major(2, 2, vec![true, false, true]);

    assert_eq!(
        result,
        Err(MatrixError::DataLengthMismatch {
            expected: 4,
            actual: 3,
        })
    );
}

#[test]
fn element_access_uses_row_major_coordinates() {
    let mut value = matrix(2, 3, &[false, true, false, true, false, true]);

    assert_eq!(value.get(1, 0), Ok(true));
    assert_eq!(value.get(0, 1), Ok(true));
    assert_eq!(value.set(0, 2, true), Ok(()));
    assert_eq!(value.get(0, 2), Ok(true));
    assert!(matches!(
        value.get(2, 0),
        Err(MatrixError::IndexOutOfBounds { .. })
    ));
}

#[test]
fn transpose_swaps_rectangular_dimensions_and_positions() {
    let value = matrix(2, 3, &[true, false, true, false, true, false]);
    let transposed = value.transpose().expect("transpose should succeed");

    assert_eq!(transposed.rows(), 3);
    assert_eq!(transposed.columns(), 2);
    assert_eq!(
        transposed.as_row_major_slice(),
        &[true, false, false, true, true, false]
    );
}

#[test]
fn union_intersection_and_complement_apply_boolean_operators() {
    let left = matrix(2, 2, &[true, false, true, false]);
    let right = matrix(2, 2, &[false, false, true, true]);

    assert_eq!(
        left.union(&right).expect("union should succeed").as_row_major_slice(),
        &[true, false, true, true]
    );
    assert_eq!(
        left.intersection(&right)
            .expect("intersection should succeed")
            .as_row_major_slice(),
        &[false, false, true, false]
    );
    assert_eq!(
        left.complement()
            .expect("complement should succeed")
            .as_row_major_slice(),
        &[false, true, false, true]
    );
}

#[test]
fn boolean_product_uses_and_within_paths_and_or_between_paths() {
    let left = matrix(2, 3, &[true, false, true, false, true, false]);
    let right = matrix(3, 2, &[false, true, true, false, true, true]);
    let product = left
        .boolean_product(&right)
        .expect("compatible Boolean product should succeed");

    assert_eq!(product.rows(), 2);
    assert_eq!(product.columns(), 2);
    assert_eq!(product.as_row_major_slice(), &[true, true, true, false]);
}

#[test]
fn construction_rejects_dimension_overflow_before_allocation() {
    let result = BooleanMatrix::new(usize::MAX, 2);

    assert_eq!(
        result,
        Err(MatrixError::DimensionOverflow {
            rows: usize::MAX,
            columns: 2,
        })
    );
}

#[test]
fn subset_comparison_checks_boolean_inclusion() {
    let subset = matrix(2, 2, &[true, false, false, true]);
    let superset = matrix(2, 2, &[true, true, false, true]);
    let unrelated = matrix(2, 2, &[false, true, false, true]);

    assert!(subset.is_subset_of(&superset).expect("matching dimensions"));
    assert!(!subset.is_subset_of(&unrelated).expect("matching dimensions"));
}

#[test]
fn binary_operations_reject_incompatible_dimensions() {
    let left = matrix(2, 2, &[false; 4]);
    let right = matrix(2, 3, &[false; 6]);

    assert!(matches!(left.union(&right), Err(MatrixError::DimensionMismatch { .. })));
}

#[test]
fn boolean_product_rejects_incompatible_inner_dimensions() {
    let left = matrix(2, 3, &[false; 6]);
    let right = matrix(2, 2, &[false; 4]);

    assert!(matches!(
        left.boolean_product(&right),
        Err(MatrixError::DimensionMismatch { .. })
    ));
}

#[test]
fn relation_properties_detect_an_equivalence_relation() {
    let equality = matrix(3, 3, &[true, false, false, false, true, false, false, false, true]);
    let properties = RelationProperties::analyze(&equality).expect("square relation");

    assert!(properties.reflexive);
    assert!(!properties.irreflexive);
    assert!(properties.symmetric);
    assert!(properties.antisymmetric);
    assert!(!properties.asymmetric);
    assert!(properties.transitive);
}

#[test]
fn relation_properties_detect_a_strict_total_order_example() {
    let less_than = matrix(3, 3, &[false, true, true, false, false, true, false, false, false]);

    assert!(!is_reflexive(&less_than).expect("square relation"));
    assert!(is_irreflexive(&less_than).expect("square relation"));
    assert!(!is_symmetric(&less_than).expect("square relation"));
    assert!(is_antisymmetric(&less_than).expect("square relation"));
    assert!(is_asymmetric(&less_than).expect("square relation"));
    assert!(is_transitive(&less_than).expect("square relation"));
}

#[test]
fn transitivity_detects_a_missing_composed_pair() {
    let relation = matrix(2, 2, &[false, true, true, true]);

    assert!(!is_transitive(&relation).expect("square relation"));
}

#[test]
fn relation_properties_reject_rectangular_matrices() {
    let value = matrix(2, 3, &[false; 6]);

    assert!(matches!(
        RelationProperties::analyze(&value),
        Err(MatrixError::RelationRequiresSquareMatrix {
            rows: 2,
            columns: 3,
        })
    ));
}
