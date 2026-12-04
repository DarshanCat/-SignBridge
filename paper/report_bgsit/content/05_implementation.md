# Implementation

## Methodology

1. The implementation follows a structured methodology that turns sign videos and typed English sentences into translations in both directions. It begins with data collection: ISL videos come from the public INCLUDE dataset, which contains many signs performed by several signers under different conditions. The ISL-CSLTR corpus of signed sentences was used once, only to test continuous signing. The recorder of the system can collect further signs for the 50 grammar words, but no such data has been used for training so far.
2. The preprocessing stage converts raw video into clean, standard numbers. Landmarks of the hands and body are extracted from the frames, their coordinates are normalized so that the signer's position and distance from the camera do not matter, frames without a usable body pose are dropped, and short gaps in a hand track are filled by interpolation.
3. In the feature stage every frame becomes a vector of 225 values (75 points with x, y and z), and the vectors are stacked in time order and resampled to 32 frames. For recognition, three sequence models are implemented: a 1D CNN, a Bidirectional GRU and a Transformer encoder. They are trained on the same split and settings, their results on the validation data are compared, and the best one is deployed. The deployed model reports a confidence and identifies signs it cannot recognize reliably.
4. The text-to-sign module works in parallel. A typed English sentence is processed with spaCy and grammar rules and becomes ISL gloss, because ISL has its own order and cannot be produced word by word. Each gloss is mapped to an animation clip through a dictionary stored in JSON files.
5. The evaluation stage calculates accuracy, top-5 accuracy, precision, recall and macro-F1 on the unseen split. Additional tests measure the browser path, frame rate, segmentation, continuous sentences, text-to-gloss quality, avatar accuracy and latency.
6. The visualization stage is a web interface built with Next.js and React. The user captures signs with a standard webcam and sees the recognized text and its confidence, or types a sentence and watches the avatar, rendered with three.js through React Three Fiber.
7. Throughout the work the system keeps its modules separate (recognition, gloss conversion, avatar) so that each can be developed, tested and improved independently, and it follows a rule of reporting only measured results.

## Control Flow

1. **Data loading and initialization.** When the application starts, the server loads the model weights, the labels, the threshold, the gloss dictionary and the spaCy model. The browser loads MediaPipe Holistic when the camera is started, and loads the avatar file and the clip list when the avatar is shown. The interface checks each component and shows its real state.
2. **Train, validation and test split.** The INCLUDE dataset is divided by the authors into 3,121 training, 347 validation and 816 test samples. The training data teaches the models, the validation data is used for model selection, early stopping and the confidence threshold, and the test data is evaluated once per model.
3. **Initial model training.** The BiGRU, the Transformer and the 1D CNN are initialized and trained in batches of 16 sequences. For every batch the model predicts the sign of each sequence, the loss against the true label is computed, and the weights are updated.
4. **Landmark extraction and normalization.** For every frame MediaPipe Holistic returns the landmarks. The coordinates are translated to the midpoint between the shoulders and divided by the shoulder width, so the result does not depend on where the signer stands. A frame without a body pose is dropped and a missing hand becomes zeros.
5. **Sequence preparation.** Signs differ in length, so every sequence is resampled linearly to 32 frames. Gaps of up to three frames in a hand track are first filled by interpolation. The order of the frames is kept, which is essential for signs that have similar hand shapes but different movement.
6. **Model comparison.** The three models are compared on the validation data and the best is chosen; the test split is then evaluated once per model.
7. **Confidence thresholding.** The model outputs a probability for each sign; the highest probability is the confidence. The threshold is the lowest value in a fixed list that gives at least 95 percent accuracy on the answered validation samples (0.7). Below it the sign is reported as UNRECOGNIZED.
8. **Live recognition.** During use the browser sends landmark frames in chunks. The segmenter cuts signs from the stream, the classifier answers each segment, accepted glosses are added to the sentence, and the English rules update the sentence.
9. **Text-to-sign processing.** The sentence is cleaned and converted to gloss with the rules. Each gloss is looked up; glosses without a clip are reported. The clips are played in order, the avatar pose is solved from the stored landmarks, and the pose is smoothed and blended.
10. **Output and further steps.** The interface shows the results of both directions. Further steps are listed in Chapter 7.

## Algorithms

### MediaPipe Holistic

1. MediaPipe Holistic combines a pose model, a hand model and a face model. It runs in the browser with WebAssembly, so the video never leaves the computer.
2. For every frame it returns 33 pose points and 21 points for each hand, which describe the arms, the body and the fingers. Only these 75 points (225 values) are used by the deployed model.
3. The model complexity is set to 0 and the CPU is used, which gives about 6.7 frames per second on the development machine.
4. Fifty face points (eyebrows, eyes, mouth) are also extracted and can be sent to the server. A model that used them gave no clear improvement on validation, so the deployed model does not use them.

### Normalization and Sequence Preparation

1. The origin of every frame is the midpoint of the shoulders and the scale is the distance between the shoulders. The vertical coordinate is rescaled to 16:9, the picture shape of the training videos.
2. A frame with no usable pose is dropped; a missing hand is zeros; a gap of at most three frames in a hand track is filled by linear interpolation if the hand is seen on both sides.
3. The frames are resampled linearly to 32, giving an input of shape 32 by 225. The same function is used in training and in live use, so the model sees the same kind of input.

### 1D Convolutional Network (deployed model)

1. The network applies three one-dimensional convolution layers over time with kernel sizes 5, 5 and 3. Every layer is followed by batch normalization and ReLU.
2. Each layer has 128 channels. The convolutions detect short movement patterns (a raised hand, a circular motion); the output is pooled over time by a global average and a global maximum, which are joined, passed through dropout (0.3) and given to a linear layer with 262 outputs.
3. It has 343,558 parameters, trains quickly and runs in about 13 ms per sign on a CPU. It was the best of the three models on validation.

### Bidirectional GRU (compared model)

1. A Gated Recurrent Unit is a recurrent network with an update gate and a reset gate that decide which earlier information is kept or discarded.
2. A bidirectional GRU runs two GRU layers over the sequence, one forward and one backward, and combines their outputs. Each frame is therefore interpreted with the movement before and after it.
3. The model used two layers (636,422 parameters) and was lighter than an LSTM of similar size, but it was less accurate than the CNN on this data.

### Transformer Encoder (compared model)

1. The Transformer encoder uses self-attention instead of recurrence. Every frame is compared with every other frame, so the model can focus on the most informative parts of a sign.
2. The landmark vectors are projected linearly, and a learned positional embedding keeps the order of the frames. Two encoder layers with four attention heads learn different relationships in the sequence.
3. The encoder output is averaged over time and given to a linear classification layer that gives the sign and its confidence. The model has 360,710 parameters; with the small amount of data per class (4 to 25 videos) it was the least accurate and the least stable.

### Confidence Threshold

1. The softmax output gives a probability for each of the 262 signs; the largest is the confidence.
2. The threshold is chosen on the validation data: the lowest value from a fixed list (0, 0.3, 0.5, 0.7, 0.8, 0.9, 0.95) that gives at least 95 percent accuracy on the answered samples. For the CNN this is 0.7 (validation coverage 0.882, accuracy on answered samples 0.961).
3. Below the threshold the sign is UNRECOGNIZED and nothing is added to the sentence.

### Sign Segmentation

1. A frame is engaged when a wrist is above a rest line (2.0 shoulder widths below the shoulder midpoint) and the wrists moved in the last ten frames.
2. A sign opens after two engaged frames and closes after six rest frames. The segment keeps five frames before and four after the sign, and segments with fewer than six engaged frames are dropped as noise.
3. Each segment goes through the same preprocessing, classifier and threshold. The method needs a short rest between signs.

### Text to Gloss

1. spaCy gives the tokens, part-of-speech tags, lemmas and dependencies of the sentence.
2. The rules put time signs first, then the subject and the objects, then the verb, then negation and modal words, and question words last. Articles, the copula, auxiliary verbs, prepositions and punctuation are removed.
3. Words that are not in the dictionary are marked for fingerspelling. Negation and questions are returned as marker tags.
4. Examples from the running system: "Where is the hospital?" gives HOSPITAL WHERE (wh-question); "Hello, how are you?" gives HELLO HOW-ARE-YOU; "I went to the market yesterday" gives YESTERDAY I MARKET GO; "I do not have a book" gives I BOOK HAVE NOT (negation).

### Gloss to English

1. Recognized glosses are collected (up to 30 per session; undo and clear are supported).
2. Rules add tense from time signs, articles, the copula and "to" after motion verbs. YESTERDAY I MARKET GO becomes "I went to the market yesterday."
3. The model gives a confidence only for each sign; there is no confidence for the whole sentence.

### Avatar Retargeting

1. Every animation clip stores the landmarks of one dataset sample. At run time the pose of each frame is solved for the avatar at hand, so the same clip works for different body proportions.
2. The arm uses two-bone inverse kinematics with an elbow hinge: the shoulder, elbow and wrist are placed so that the hand reaches the target position. Positions are scaled by the avatar's arm length.
3. The wrist orientation comes from the palm, and each finger joint gets its own direction with joint-angle limits, so no finger bends backwards. A head sphere and a torso ellipse keep the hands out of the body.
4. Measured on the avatar (10 clips, 467 hand frames), the retargeter placed the wrist within 0.005 shoulder widths of the target and the hand direction within 0.2 degrees, against 0.39 and 25.8 degrees for the stored rotation tracks.

### Smoothing and Transitions

1. Inside a sign the pose is smoothed by an adaptive filter in the One Euro family (minimum cutoff 6 Hz, speed coefficient 0.3), which steadies a still hand and does not delay a fast stroke. Between signs a fixed time constant is used.
2. Consecutive clips are blended with a smoothstep crossfade of 0.25 s by default (0.15 to 0.3 s allowed, 0.1 s between fingerspelled letters). Every clip starts and ends in a relaxed rest pose.
3. The face is neutral with blinking only. The clips carry no face data and the system does not fake emotional or grammatical expressions; questions and negation are shown only as a small head movement.

## Training and Prediction

1. **Data preprocessing:** the landmarks of the INCLUDE videos were extracted and normalized; features of all 4,284 processed videos are stored with the authors' split (3,121, 347 and 816 samples) and 262 classes.
2. **Splitting:** the authors' predefined split is used without change. Because the dataset has no signer identifiers, signer independence cannot be checked, and every result is labelled "authors' predefined split, signer independence not verified".
3. **Coordinate normalization:** shoulder midpoint, shoulder width and resampling to 32 frames, as described above.
4. **Training:** each model is trained with the Adam optimizer (learning rate 0.001), cross-entropy loss, batch size 16, at most 60 epochs, early stopping with patience 10 on the validation split, and Gaussian noise of standard deviation 0.01 on the inputs. Three seeds were trained for each model.
5. **Prediction:** the live system gives the top three signs with their confidence; the best is accepted if its confidence reaches the threshold.
6. **Evaluation:** accuracy, top-5 accuracy, macro precision, macro recall and macro-F1; accuracy against coverage at several thresholds; per-class accuracy and confusion pairs.
7. **Saving the model:** the weights, the label mapping and the threshold are saved in `backend/models/`, so the web application recognizes signs without retraining.

## Tools and Technologies

Table: Tools and their use
| Tool | Use in the project |
|---|---|
| MediaPipe Holistic | Landmark extraction in the browser |
| PyTorch | Training and running the 1D CNN, BiGRU and Transformer |
| FastAPI, uvicorn | REST and WebSocket server |
| spaCy | Tokenization, part-of-speech tags and dependencies |
| Next.js, React, TypeScript, Tailwind CSS | Web interface |
| three.js, React Three Fiber, three-vrm | 3D avatar rendering and VRM humanoid support |
| Blender | Converting the Rocketbox avatar to a VRM-ready file |
| pytest, vitest, ESLint, TypeScript | Automated tests and code checks |
| Git | Version control |

## User Interface

The interface has tabs for the Conversation (the default view), Sign to English, English to Sign, Record sign, Signer review and Landmark check. The Conversation view brings both directions together.

![Sign to text in the conversation view: the accepted sign HAT with its confidence, the gloss so far and the English sentence](docs/diagrams/light/ui_conversation_sign_to_text.png){w=11.5}

In the sign-to-text direction the camera panel shows the signer with an optional landmark overlay. The accepted signs appear as chips with the confidence that the model reported, the gloss so far and the English sentence are shown below them, and a sign below the threshold is shown as UNRECOGNIZED with its confidence.

![Both directions in the conversation view: a signed message and a typed message that the avatar is signing, with the current gloss chip highlighted](docs/diagrams/light/ui_conversation_text_to_sign.png){w=11.5}

In the text-to-sign direction the typed message appears as a "You" bubble, the gloss appears in a "System (Gloss)" bubble as chips, and a gloss that has no clip is marked "no clip". The avatar panel has play or pause, replay, speed 0.5x, 0.75x, 1x and 1.5x and a progress bar, and it highlights the chip of the sign that is being played.

![Sign to English tab: isolated recognition with the landmark buffer, the top predictions and the English sentence](docs/diagrams/light/ui_sign_to_english.png){w=11.5}

## Advantages and Disadvantages

Advantages:

- Bidirectional communication in one application.
- Landmark-based recognition that works with a standard webcam and keeps the video on the user's machine.
- Confidence for every sign and an explicit UNRECOGNIZED answer.
- Grammar-based conversion of English to ISL gloss instead of word-by-word translation.
- A 3D avatar that works for different body proportions and reports missing clips.
- Free tools, no special hardware, and an interface that shows the real state of every component.

Disadvantages:

- Recognition is sign by sign with pauses; continuous sentence recognition is not supported.
- The vocabulary is limited to 262 signs, and a sign outside it may be answered with a wrong class.
- Accuracy depends on the camera picture shape, lighting and the size of the signer in the picture.
- The clips are automatic retargets, not reviewed by a signer; 51 glosses and all fingerspelling letters have no clip.
- The face is neutral, so grammatical facial markers are not shown.
- Results depend on the dataset quality and the number of signers; signer independence is not verified.
