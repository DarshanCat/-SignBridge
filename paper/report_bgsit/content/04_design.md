# System Analysis and Design

## System Analysis

System analysis is the first phase in the development of SignBridge. It studies the communication difficulties between deaf and hearing individuals and the technical choices that can reduce them. Traditional communication fails when one person does not know sign language. SignBridge aims to remove this gap through a platform for bidirectional ISL translation that is easy to use and widely available.

### Analysis of the Problem

The system converts ISL signs into English text. A webcam captures the hands and the body, and MediaPipe Holistic extracts the landmarks that describe the gesture. The landmarks go to the recognition model, and the recognized signs become English text. This is the sign-to-text stage. The system also supports the reverse process: the hearing user types an English sentence, the sentence becomes ISL gloss, the gloss is mapped to sign movements and a 3D avatar shows them. This gives the deaf user a visual reply.

Deep sequence models recognize the signs because a sign is a movement over time, not a single picture. The BiGRU reads the sequence in both directions, the Transformer relates all frames with self-attention, and the 1D CNN finds local movement patterns. The system consists of modules (webcam input, landmark extraction, recognition, text generation, text processing, gloss conversion and avatar animation) that exchange information and can be tested and improved separately.

### Feasibility Study

- **Technical feasibility:** MediaPipe Holistic runs in a browser on a normal laptop, landmark classification needs a small model that runs on a CPU (13 ms per sign), and a web browser can render a rigged 3D avatar. All were demonstrated in the prototype.
- **Economic feasibility:** every tool used is free or open source (MediaPipe, PyTorch, spaCy, FastAPI, Next.js, three.js, Blender). The avatar model is under the MIT licence. No special hardware is needed.
- **Operational feasibility:** the interface needs only a camera and a browser, and it can be used by people without technical knowledge. Missing signs and recognition failures are reported, so users know what the system cannot do.
- **Legal and ethical feasibility:** only public dataset videos were used, no new video of any person was collected, the user's video stays in the browser, and the dataset licence is followed.

### Stakeholders

- **Deaf users** who sign to the camera and read the sentence.
- **Hearing users** who type a message and watch the avatar.
- **ISL signers and linguists** who should review the clips and the gloss rules.
- **Developers and researchers** who record new signs and extend the system.

## High Level Design

The high level design describes the overall structure of the system and the components that translate ISL into English text and English text into sign animations. The system captures sign movements through a webcam and uses MediaPipe Holistic to find the important body landmarks. It uses deep learning, natural language processing and 3D animation in one application.

The first direction converts ISL gestures into English text. The user signs in front of the webcam; the browser captures the frames and extracts the landmarks; the landmarks are sent to the server, which normalizes them, cuts out the signs, classifies them and builds the sentence. The second direction converts English text into ISL. The user types a sentence; the server analyses it and creates a gloss sequence; the browser looks up the clips and the avatar performs them.

### System Architecture

The architecture is an integrated, bidirectional framework with a browser part and a server part. The browser captures the video, extracts the landmarks, draws the avatar and shows the interface. The server classifies the landmark sequences, converts text to gloss and gloss to English, and plans the avatar clips. Files for the model, dictionary, clips and avatar are loaded when needed. The layers are:

Input acquisition layer:

- Webcam input (1280x720 requested, frame rate decided by the device).
- English text input from the keyboard.

Preprocessing layer:

- Frame handling in the browser and a rolling buffer of 60 landmark frames.
- Normalization to the shoulder midpoint, scaling by shoulder width, hand-gap filling and resampling to 32 frames.

Landmark extraction layer:

- Hand landmark detection (21 points per hand) and body-pose landmark detection (33 points) with MediaPipe Holistic. Face points are also extracted, but the deployed model does not use them.

Gesture recognition layer:

- Sign segmenter for continuous signing.
- 1D CNN classifier (deployed) with the BiGRU and Transformer Encoder as compared models.
- Confidence threshold and the UNRECOGNIZED answer.

Translation layer:

- Gloss to English sentence conversion by rules.
- English sentence processing with spaCy and conversion to ISL gloss by rules.

3D avatar animation layer:

- Gloss to clip mapping through the sign dictionary and the avatar plan.
- Run-time retargeting (inverse kinematics, finger limits), smoothing and crossfades.

Output and user interface layer:

- Recognized text, confidence, gloss chips and the conversation bubbles.
- 3D avatar with play, pause, replay, speed control and progress.
- Landmark overlay toggle and clear feedback messages.

![System architecture of SignBridge](docs/diagrams/light/architecture_layers.png){w=15.5}

The architecture connects all layers for both directions. In the sign-to-text direction the webcam frames are turned into landmarks in the browser. The landmarks travel over the WebSocket to the server, where the segmenter, the normalization and the classifier produce a gloss with a confidence. The gloss is added to the sequence if the confidence is sufficient, and the English rules produce the sentence, which the interface displays. In the text-to-sign direction the typed sentence is sent to the server, which returns the gloss and the markers. The browser asks which glosses have a clip, loads the clips, and the player and retargeter pose the avatar frame by frame. Both directions are integrated in the same interface.

## Low Level Design

### Use Case Diagram

![Use case diagram](docs/diagrams/light/usecase_diagram.png){w=15.5}

The use case diagram shows the interaction between three actors: the deaf signer, the hearing user and the signer reviewer. The deaf signer performs ISL signs in front of the webcam. The use cases for this actor are recognizing isolated signs, recognizing continuous signs, sending a signed message, toggling the landmark overlay and recording sign takes. Recognizing a sign includes extracting landmarks, and showing UNRECOGNIZED extends the recognition when the confidence is below the threshold.

The hearing user types an English message, watches the avatar sign it, controls the playback and speed, and reads the English sentence that comes from the signer. Watching the avatar includes converting the text to gloss, and reporting a missing clip extends it when a gloss has no clip. The signer reviewer, an ISL signer, reviews clips; the review pages exist, but no clip has been reviewed so far.

### Sequence Diagrams

![Sequence diagram of sign to text](docs/diagrams/light/sequence_sign_to_text.png){w=15.5}

The sign-to-text sequence begins when the deaf signer signs in front of the camera and the browser interface captures the video frames. MediaPipe extracts the 75 landmarks of the hands and the body (225 values) and the browser sends them to the prediction API in chunks every 250 ms. The segmenter finds the boundaries of the sign; after six rest frames the sign is closed, its frames are normalized and resampled to 32 frames and the CNN gives the probabilities. If the confidence is at least 0.7 the gloss is added to the sequence and the English rules build the sentence; otherwise the sign is reported as UNRECOGNIZED and nothing is added. The browser then shows the sign, its confidence, the gloss chips and the sentence.

![Sequence diagram of text to sign](docs/diagrams/light/sequence_text_to_sign.png){w=15.5}

The text-to-sign sequence begins when the hearing user types a message. The NLP service parses the sentence with spaCy and applies the gloss rules, and returns the gloss and the markers. The avatar plan tells which glosses have clips; those without a clip are listed. The player loads the clips and, for each clip, the retargeter solves the pose (inverse kinematics and finger limits), the pose is smoothed and crossfaded and the avatar performs it. The interface highlights the current gloss chip and shows the progress.

### Activity Diagram

![Activity diagram of both directions](docs/diagrams/light/activity_diagram.png){w=15.5}

The activity diagram shows both workflows. In the sign-to-text lane the system captures webcam frames, extracts landmarks, segments a sign, normalizes and resamples it, classifies it, and checks the confidence. If the confidence is at least 0.7 it adds the gloss and builds the sentence; if not, it reports UNRECOGNIZED and waits for the next sign. In the text-to-sign lane the system takes the typed message, parses it and converts it to gloss, looks up the clip of every gloss, and checks whether a clip exists. If it does, the clips are retargeted, smoothed and crossfaded and played on the avatar; if not, the missing clip is reported and the next gloss is processed.

### Data Design

The data structures of the system are small and file based. Nothing is stored on the server at run time except recorder takes.

Table: Main data structures
| Data | Content |
|---|---|
| Landmark frame | pose 33 points, left hand 21, right hand 21 (x, y, z each); optional 50 face points; a missing hand is zeros |
| Feature vector | 75 points x 3 = 225 values per frame, normalized to the shoulder midpoint and shoulder width |
| Sequence | 32 frames x 225 values after gap filling and linear resampling |
| Model files | `isl_model.pt` (weights), `labels.json` (262 classes, 225 features, 32 frames, architecture), `threshold.json` (0.7 and how it was chosen) |
| Gloss dictionary | `gloss_dictionary.json`: 313 signs (263 INCLUDE classes and 50 grammar words) with forms and notes |
| Animation clip | JSON with rotation tracks for the avatar bones and the source landmarks of one dataset sample; 262 clips |
| Avatar file | VRM humanoid with three joints per finger and blink shapes |
| Recorder take | landmark sequence with a signer ID and the sign name, kept outside the repository |

### Interface Design

Table: Main REST and WebSocket interfaces
| Interface | Purpose |
|---|---|
| WebSocket `/ws/predict` | Live recognition: the client sends `frames`, `predict`, `undo`, `reset`, `flush`; the server answers `state`, `prediction`, `sign`, `stream`, `sequence`, `error` |
| POST `/api/nlp/text-to-gloss` | English sentence to gloss with marker tags |
| POST `/api/nlp/gloss-to-text` | Gloss sequence to an English sentence |
| POST `/api/avatar/plan` | Which glosses have a clip and in which order they are played |
| GET `/api/avatar/registry` | Status of each clip |
| GET `/api/model/status`, `/api/health` | State of the model and the backend |
| POST `/api/record/sign` | Store a recorded take (landmarks only) after quality checks |

### Module Design

Table: Modules and their responsibilities
| Module | Responsibility |
|---|---|
| Camera and capture (browser) | Open the webcam, run MediaPipe, keep the landmark buffer, draw the overlay |
| Prediction channel (browser and server) | Send landmark chunks, receive signs and sentences |
| Segmenter (server) | Find where a sign starts and ends in the stream |
| Preprocessor (server) | Normalize, fill gaps and resample the sequence |
| Classifier (server) | Compute probabilities and apply the threshold |
| NLP (server) | Text to gloss and gloss to English rules |
| Avatar planner (server) | Decide which clips can be played |
| Player and retargeter (browser) | Load clips, solve the pose, smooth and blend, drive the avatar |
| Interface (browser) | Conversation, panels, status, framing guide, playback controls |
