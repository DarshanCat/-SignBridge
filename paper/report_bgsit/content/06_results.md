# Testing and Results

All results on the INCLUDE dataset in this chapter are on the **authors' predefined split, signer independence not verified**. The test split was evaluated once per model, model selection and the confidence threshold used only the validation split, and no number below was estimated: each comes from a result file of the project (`docs/evaluation`) or from a measurement described here.

## Testing Strategy

The project is tested at three levels.

- **Unit and component tests.** The backend has 430 automated tests (pytest) that cover landmark normalization, preprocessing, the models, the confidence threshold, the segmenter, the text-to-gloss and gloss-to-English rules, the avatar plan, the recorder and the API. The frontend has 221 automated tests (vitest) that cover the landmark conversion, the prediction socket, the avatar player (crossfade timing, missing clips, fingerspelling order), the retargeter (valid rotations, finger joint limits on all 262 clips), the smoothing filter, the conversation view and each of its panels (bubbles, gloss chips, playback controls, overlay toggle and the sign-to-text details). The TypeScript compiler and ESLint report no errors.
- **Integration tests.** The API is tested through its REST and WebSocket interfaces with real landmark sequences, including the cases of no trained model, unusable landmarks and a missing clip.
- **End-to-end tests.** The production build was run in a real Chrome browser with a fake camera that plays a video file, so the whole chain from webcam to sentence and from typed text to avatar was exercised without a person in front of the camera.

Table: Automated checks
| Check | Result |
|---|---|
| Backend tests (pytest) | 430 passed |
| Frontend tests (vitest, 37 files) | 221 passed |
| TypeScript compiler | no errors |
| ESLint | no errors |
| Production build | compiled |

## Dataset and Experimental Setup

The data is INCLUDE as processed in this project: 4,284 videos of 262 classes (INCLUDE lists 263 classes; the videos of one class are not in the released archives), with 4 to 25 videos per class. The authors' split has 3,121 training, 347 validation and 816 test samples. The dataset has no signer identifiers. The three models were trained with the same split, settings and seeds (Adam, learning rate 0.001, batch size 16, early stopping with patience 10, noise 0.01). Three seeds were trained for each model; the test split was evaluated once for each trained model.

## Comparison of the Models

Table: Models on INCLUDE (authors' predefined split, signer independence not verified)
| Model | Parameters | Validation macro-F1 (3 seeds) | Test top-1 | Test top-5 | Test macro-F1 |
|---|---|---|---|---|---|
| 1D CNN | 343,558 | 0.913 +/- 0.009 | 0.913 | 0.990 | 0.911 |
| BiGRU | 636,422 | 0.818 +/- 0.030 | 0.793 | 0.973 | 0.787 |
| Transformer | 360,710 | 0.684 +/- 0.037 | 0.733 | 0.960 | 0.710 |

The validation column is the mean and standard deviation over three seeds; the test columns are the single test evaluation of the seed-0 model of each architecture.

![Test accuracy and macro-F1 of the three models (seed 0, 816 test samples; authors' predefined split, signer independence not verified)](paper/report/figures/chart_model_comparison.png){w=12.5}

The 1D CNN is clearly the best model, so it is the deployed one. The BiGRU and the Transformer, which the Phase-1 plan proposed as the recognition models, were compared and are worse on this data. The Transformer is also the least stable across seeds. With only 4 to 25 videos per class, the smaller and more constrained convolutional model generalizes better than the recurrent and attention-based models. A face block of 50 eyebrow, eye and mouth points was tested as an additional input; it changed the validation macro-F1 of the CNN by +0.007 (interval -0.026 to +0.040), which is no clear change, so it was not adopted.

## Confidence Threshold and Coverage

Table: CNN on the 816 test samples at several confidence thresholds (seed 0)
| Threshold | Coverage (answered) | Accuracy among answered | Unrecognized samples |
|---|---|---|---|
| 0.00 | 1.000 | 0.913 | 0 |
| 0.50 | 0.956 | 0.935 | 36 |
| 0.70 (live) | 0.868 | 0.955 | 108 |
| 0.80 | 0.816 | 0.970 | 150 |
| 0.90 | 0.745 | 0.977 | 208 |
| 0.95 | 0.656 | 0.976 | 281 |

At the live threshold of 0.7 the system answers 86.8 percent of the samples, and 95.5 percent of the answers are correct; the other samples are reported as UNRECOGNIZED instead of being converted into a wrong word. The threshold was chosen on validation data (validation coverage 0.882 and accuracy among answered samples 0.961), not on the test data.

![Coverage and accuracy among answered samples against the confidence threshold (authors' predefined split, signer independence not verified)](paper/report/figures/chart_threshold_curves.png){w=12.5}

## Browser Path Compared with the Offline Test

An accuracy measured on stored features does not tell how the model behaves behind a browser and a webcam. The same test videos were therefore passed frame by frame through a real browser with MediaPipe in two picture shapes, and the answers were compared with those from the stored features.

Table: CNN accuracy at the validation-chosen threshold on 312 test videos, mean and standard deviation over three seeds (authors' predefined split, signer independence not verified)
| Input | Accuracy | Confident wrong answers |
|---|---|---|
| Offline stored features | 0.85 +/- 0.03 | not listed |
| Browser, 16:9 picture | 0.84 +/- 0.05 | 0.04 +/- 0.00 |
| Browser, 4:3 picture, vertical scale corrected | 0.71 +/- 0.05 | 0.07 +/- 0.01 |
| Browser, 4:3 picture, not corrected | 0.06 +/- 0.02 | 0.41 +/- 0.08 |

The loss between the offline test and the browser is small for a 16:9 picture and about 14 points for a 4:3 picture. If the shape of the picture is ignored, the model is confidently wrong. The interface therefore corrects the vertical coordinate, asks for a 16:9 camera and shows a warning when the signer appears small in the picture (shoulder width below 10 percent of the picture width), because accuracy falls for small signers.

## Frame Rate

Landmark extraction in the browser reaches 6.7 frames per second on the development machine, while the training features come from every second frame of the videos (12.5 frames per second). Thinning the validation sequences to 6.7 frames per second lowered the CNN's validation macro-F1 from 0.913 to 0.881 on average over three seeds. Training with a frame-rate augmentation was tested with eight seeds per arm: the validation macro-F1 changed by +0.34 points at 12.5 frames per second (interval -1.29 to +1.97) and by +0.99 points at 6.7 frames per second (interval -1.44 to +3.42). Both intervals include zero, so there is no clear effect and the augmentation is not used.

## Sign Segmentation

The segmenter was tested on synthetic streams that join three to five test signs of different classes, with a number of extra still frames inserted between the signs.

Table: Segmentation of 322 test signs (counts, with the percentage of the 322 signs in brackets; authors' predefined split, signer independence not verified)
| Rest frames between signs | Split correctly | Recognized correctly | Accepted but wrong | UNRECOGNIZED |
|---|---|---|---|---|
| 0 (natural margins only) | 242 (75.2) | 188 (58.4) | 20 (6.2) | 34 (10.6) |
| 10 | 316 (98.1) | 247 (76.7) | 22 (6.8) | 47 (14.6) |
| 20 | 320 (99.4) | 248 (77.0) | 23 (7.1) | 49 (15.2) |

With at least ten still frames between signs the segmenter splits 98.1 percent of the signs correctly and 76.7 percent are recognized correctly, compared with 82.8 percent for whole isolated samples. With only the natural margins of the recordings a quarter of the signs are merged with a neighbour or cut into pieces, which shows that signs signed back to back cannot be separated by this method. The rest frames in the test are synthetic, and real people may pause differently.

## Test on Continuous Sentences of Another Corpus

The deployed recognizer and segmenter were run once on 235 videos of the ISL-CSLTR corpus, which has signed sentences with gloss annotations by its authors (a different dataset and recording set-up). The segmenter found exactly one segment in 231 of the 235 videos, 0 of 334 covered gloss tokens appeared among the answers, and none of the 99 answers (41.8 percent of 237 segments passed the threshold) was a gloss of its sentence. The model, trained on isolated signs, answers a whole sentence with one class. The system therefore does **not** perform continuous sentence recognition; it recognizes isolated signs, and a sentence can be built only from signs separated by pauses. The test also shows that signs outside the 262 classes are answered with some class instead of UNRECOGNIZED.

## Text to Gloss

Against the glosses written by the corpus authors for 101 sentences, the rule-based text-to-gloss step gave an exact match of 0.030, a gloss word error rate of 0.782, a bag-of-gloss-tokens F1 of 0.508 and a BLEU-4 of 2.5. The corpus keeps English word order and its own spellings, while the rules of the system reorder the signs and drop function words, so these numbers measure agreement with that convention and not whether either is correct ISL. The rules are assumptions that have not been validated by a signer.

## Avatar Evaluation

The retargeter was measured on the avatar by forward kinematics on 10 clips (467 hand frames). Position errors are in source shoulder widths, measured from the shoulder joint.

Table: Avatar retargeting compared with the stored rotation tracks
| Measure | Stored clip tracks | Retargeter |
|---|---|---|
| Wrist position error | 0.39 | 0.005 |
| Index fingertip position error | 0.31 | 0.15 |
| Hand direction error (degrees) | 25.8 | 0.2 |
| Hands inside the head or the body | 0.9 percent | 0.2 percent |

On all 262 clips (8,140 frames) every rotation was finite and no finger joint other than the thumb left its allowed range. The smoothing filter reduced the jitter of the retargeted motion by 51 percent with a median delay of about 10 ms and kept 97.6 percent of the largest stroke. In a real GPU Chrome browser the 4.5 MB avatar file loaded in 3.6 s and playback ran at 118 to 120 frames per second on a 120 Hz display (local server). The coverage of the clip library is 262 of 313 dictionary glosses (84 percent); 51 glosses and all 26 fingerspelling letters have no clip, and the system reports them as "no clip".

![The same signs on two avatars (HELLO, DOCTOR, HOSPITAL): upper row the earlier avatar, lower row the realistic avatar; the hands are in the same places](docs/screenshots/avatar_realistic/side_by_side.jpg){w=13}

## Latency

Table: Cost of each stage on the development machine (13th generation Intel Core i5, headless Chrome, local server, no network); median with 95th percentile in brackets
| Stage | Time in ms |
|---|---|
| Landmark extraction per frame (CPU delegate) | 149 (178) |
| Preprocessing one sequence | 0.88 (1.15) |
| Model forward pass for one sequence | 13.1 (29.7) |
| One whole sign over the WebSocket | 33.6 (201.3) |

The extraction of landmarks in the browser, about 150 ms per frame, is the main cost; the server needs only a few tens of milliseconds per sign. The numbers are for one machine and a local server, so they are not a promise for other set-ups.

## End-to-End Demonstration

The production build was run in a real Chrome browser with a fake camera that played a head-masked video of the sign HAT taken from the validation split. The model accepted HAT with a confidence of 100 percent, the gloss so far was HAT and the English sentence was "The hat." The signed message appeared in the conversation as a "You" bubble and a "System (Gloss)" bubble. The typed message "I went to the hospital yesterday" produced the gloss YESTERDAY I HOSPITAL GO, the avatar signed the first three glosses, GO was marked "no clip", and the current gloss chip was highlighted during playback (Fig 5.2). This is one video and one run to show that the chain works; it is not a measurement of accuracy.

## Discussion

- **What works:** the browser keeps the video private; the 1D CNN recognizes 262 isolated signs with 95.5 percent of the answers correct at the live threshold; low-confidence signs are rejected; a typed sentence becomes gloss and is signed by the avatar with smooth transitions; the interface reports missing clips and the state of every component.
- **What does not work yet:** continuous sentence recognition, signs outside the vocabulary, fingerspelling clips, facial expressions, a review of the clips and the rules by ISL signers, and results for signers unseen in training.
- **Why the results are labelled:** the dataset has no signer identifiers, so a person may appear in the training and the test data and the accuracies are probably optimistic for new people.

## Differences from the Phase-1 Plan

The implemented system differs from the Phase-1 plan in several places. The differences come from measurements and from design decisions and are listed here so that the report remains accurate.

Table: Phase-1 plan compared with the implemented system
| Phase-1 plan | Implemented system | Reason |
|---|---|---|
| BiGRU and Transformer Encoder recognize the signs | 1D CNN is deployed; BiGRU and Transformer were trained and compared | The CNN was clearly the best on validation (0.913, 0.818, 0.684) |
| Hand, body-pose and facial landmarks are used | Hand and body-pose landmarks (225 values) are used; 50 face points are extracted but not used | The face block gave no clear gain on validation |
| About 50 to 100 signs | 262 recognized signs, 313 dictionary entries, 262 clips | The complete INCLUDE dataset was processed |
| Facial expressions on the avatar | Neutral face with blinking; questions and negation shown as a small head movement | The clips have no face data and expressions are not faked |
| Animation clips created with Blender | Clips are retargeted automatically from dataset landmarks and posed at run time; Blender was used only to convert the avatar | One clip per sign could be produced for all 262 signs without manual animation |
| Flask, HTML, Bootstrap, Unity or Three.js | FastAPI backend; Next.js and React frontend; three.js with React Three Fiber | A single web application with a typed, tested interface |
| MongoDB or PostgreSQL for the dictionary | JSON files for the dictionary, clips and model data | The data is small and read-only at run time |
| TensorFlow or Keras | PyTorch | Chosen for the training and evaluation tools |
| Continuous sentence-level recognition as a goal | Isolated recognition with a segmenter for signs separated by pauses | A test on another corpus recognized 0 of 334 signs; stated as a limit |
