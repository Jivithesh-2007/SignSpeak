import os
import json
import logging
import numpy as np
from sklearn.metrics import classification_report, confusion_matrix
from app.ml.train import generate_simulated_coordinate_dataset

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("EvaluateModel")

def main():
    print("=========================================================")
    print("  SignSpeak Classifier Evaluation Studio  ")
    print("=========================================================")

    model_path = "models/isl_classifier.onnx"
    labels_path = "models/labels.json"

    if not os.path.exists(model_path) or not os.path.exists(labels_path):
        logger.error("Error: Models are not compiled yet. Please run 'python app/ml/train.py' first.")
        return

    # Load labels
    with open(labels_path, "r") as f:
        labels_map = {int(k): v for k, v in json.load(f).items()}
    
    unique_labels = list(labels_map.values())
    print(f"Loaded {len(unique_labels)} Gesture Target Classes: {unique_labels}")

    # Load ONNX session for evaluation
    try:
        import onnxruntime as ort
        session = ort.InferenceSession(model_path)
    except Exception as e:
        logger.error(f"Failed to load ONNX runtime session: {e}")
        return

    # Generate a validation set
    test_df = generate_simulated_coordinate_dataset(num_samples_per_class=30)
    X_val = test_df.iloc[:, :126].values
    y_val = test_df["label"].values

    logger.info(f"Running validation tests on {len(X_val)} synthetic augmented coordinates...")

    # Run predictions through ONNX session
    input_name = session.get_inputs()[0].name
    predictions = []
    
    for i in range(len(X_val)):
        input_data = np.expand_dims(X_val[i].astype(np.float32), axis=0)
        outputs = session.run(None, {input_name: input_data})
        pred_idx = int(outputs[0][0])
        predictions.append(labels_map.get(pred_idx, "UNKNOWN"))

    # Print Confusion Matrix and Classification report (Requirement 6)
    print("\nConfusion Matrix:")
    try:
        cm = confusion_matrix(y_val, predictions, labels=unique_labels)
        print(cm)
    except Exception as e:
        print("Could not pretty-print confusion matrix:", e)

    print("\nPrecision, Recall, F1 evaluation report on validation targets:")
    print(classification_report(y_val, predictions, target_names=unique_labels))

    print("=========================================================")
    print("  Evaluation Completed!")
    print("=========================================================")

if __name__ == "__main__":
    main()
