# Software Requirements Specification

## Functional Requirements

The SignBridge system must provide bidirectional communication between people who use ISL and people who communicate through spoken or written English. It captures signs through a webcam in real time and converts them into English text. Since ISL uses hand movements, body posture and non-manual signals, the system collects and processes this visual information to understand the performed signs. It also converts typed English into ISL gloss and shows it through a 3D avatar.

The functional requirements implemented in the system are listed below.

Table: Functional requirements
| ID | Requirement |
|---|---|
| FR1 | Capture live video from a standard webcam in the browser and keep the video on the user's machine |
| FR2 | Extract hand and body-pose landmarks from every frame with MediaPipe Holistic |
| FR3 | Normalize the landmarks and prepare a fixed-length sequence of 32 frames with 225 values each |
| FR4 | Recognize an isolated sign with the deep sequence model and return the best signs with their confidence |
| FR5 | Report a sign below the confidence threshold as UNRECOGNIZED and add nothing to the sentence |
| FR6 | Detect the start and end of signs in a continuous stream when the signer pauses between signs |
| FR7 | Accumulate recognized glosses, allow undo and clear, and convert them into an English sentence |
| FR8 | Accept typed English text and convert it into ISL gloss with markers for questions and negation |
| FR9 | Map each gloss to an animation clip, and report glosses that have no clip |
| FR10 | Play the clips on a 3D avatar with smooth transitions, with play, pause, replay, speed control and a progress bar |
| FR11 | Show a conversation view in which every message is a "You" bubble and a "System (Gloss)" bubble with gloss chips |
| FR12 | Show the camera picture with an optional landmark overlay of the hands and pose |
| FR13 | Provide a recorder for new sign takes (landmarks only, with a signer ID) and a review page for clips |
| FR14 | Report the state of every component (backend, model, camera, landmark extraction, clips) from real checks |

After landmark extraction the system prepares the data for the deep models, which learn the movement patterns of the signs. The preprocessing arranges the landmarks into the format that the models expect. For continuous signing the system finds the individual signs in the stream and builds a sentence from the accepted signs. For the reverse direction the system converts the entered text into a gloss sequence, finds the corresponding clips and shows them on the avatar so that a deaf user can understand the message. The interface must let the user start the camera, read the English text, type a sentence and watch the avatar. The components must work together so that the recognized signs and the generated text stay connected.

## Non-Functional Requirements

**Reliability and honesty.** The recognizer must not present a guess as a result. Every prediction has a confidence, and a sign below the threshold is shown as UNRECOGNIZED. Missing animation clips are reported. No number in the interface is typed in; the numbers come from the model at run time.

**Performance.** The time between a finished sign and its text should be short. The measured costs on the development machine are about 150 ms per frame for landmark extraction in the browser, 13 ms for the model and about 34 ms for a whole sign over the WebSocket. The avatar should play smoothly; it reached 118 to 120 frames per second on a 120 Hz display.

**Adaptability.** The system should tolerate different signing speeds, hand positions and common lighting. The model is trained on many INCLUDE signers; the interface asks for a 16:9 camera and warns when the signer appears too small in the picture, because accuracy falls for small signers.

**Usability.** The interface must be simple for deaf and hearing users, with clear feedback, keyboard shortcuts for the main actions and readable labels. It supports a light and a dark theme and respects reduced motion settings.

**Privacy and security.** Video is processed in the browser and is never uploaded or stored. Only landmark numbers are sent to the server, and nothing is stored at run time except recorder takes, which need a signer ID and are kept out of the repository.

**Compatibility and cost.** The system must run on a common computer with a webcam and a modern browser and must not need special hardware, so that schools, hospitals and offices can use it.

**Maintainability and scalability.** The modules (recognition, text processing, avatar) are separate and can be tested and improved independently. New signs can be added by recording takes and building clips; the recognizer must be retrained for new classes.

## System Requirements

The system needs a computing environment for real-time video capture, landmark extraction, deep learning inference, text processing and 3D rendering. MediaPipe Holistic is the landmark framework. The recognition models are written in PyTorch. The interface is a web application so that no installation is needed on the user's machine other than a browser.

### Hardware Requirements

- A computer or laptop with a built-in or external webcam (720p or better recommended).
- A multi-core processor; the development machine is a 13th generation Intel Core i5 with 16 logical processors.
- 8 GB RAM recommended (4 GB is the minimum for running the application).
- A graphics adapter that supports WebGL for the 3D avatar.

### Software Requirements

Table: Software requirements and the versions used
| Component | Software |
|---|---|
| Operating system | Windows 11 (development); Linux is also possible |
| Backend language and framework | Python 3.11, FastAPI with uvicorn |
| Deep learning | PyTorch (CPU build) |
| Natural language processing | spaCy with the en_core_web_sm model |
| Landmark extraction | MediaPipe Holistic (JavaScript, runs in the browser) |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 3.4 |
| 3D avatar | three.js 0.169, React Three Fiber 9, @pixiv/three-vrm 3.5.5 |
| Avatar model | Microsoft Rocketbox Female_Adult_03, converted to VRM (MIT licence) |
| Testing | pytest, vitest, TypeScript compiler, ESLint |
| Browser | A current Chrome or Edge with WebGL and camera access |
| Development tools | Visual Studio Code, Git, Blender (model conversion) |

### Interface and Data Requirements

The recognition channel is a WebSocket (`/ws/predict`) that carries landmark numbers only. The text and avatar functions use REST endpoints such as `/api/nlp/text-to-gloss` and `/api/avatar/plan`. The data files are the trained model and its labels, the confidence threshold, the gloss dictionary of 313 signs, the 262 animation clips and the avatar file. The full list of endpoints is given in Appendix A.

## Assumptions and Constraints

- The signer faces the camera with the head, shoulders and both hands in view, and pauses briefly between signs in continuous mode.
- The vocabulary is limited to the 262 recognized signs; other signs may be answered with a wrong class.
- The training data has no signer identifiers, so accuracy on new signers is not guaranteed.
- The avatar clips are automatic retargets of dataset samples and are not reviewed by an ISL signer.
- The INCLUDE dataset licence is stated differently by two sources; the stricter one (CC BY-NC-SA 4.0) is followed, so the data and derived material are for non-commercial use with attribution.
