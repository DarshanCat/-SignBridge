#! APPENDIX A: INTERFACES OF THE BACKEND

Table: REST and WebSocket interfaces of the backend
| Interface | Purpose |
|---|---|
| WebSocket `/ws/predict` | Live recognition of signs from landmark frames |
| GET `/api/health` | State of the backend |
| GET `/api/model/status` | State of the trained model (classes, architecture, threshold) |
| GET `/api/model/signs` | The 262 signs the model can recognize |
| POST `/api/signs/recognize` | Recognize one sign from a landmark sequence |
| POST `/api/signs/translate` | Recognize a sequence and translate it |
| POST `/api/landmarks/extract` | Validate and normalize a landmark sequence |
| POST `/api/nlp/text-to-gloss` | English sentence to ISL gloss with markers |
| POST `/api/nlp/gloss-to-text` | Gloss sequence to an English sentence |
| GET `/api/avatar/animations` | List of the animation clips |
| POST `/api/avatar/plan` | Which glosses have a clip and the order to play |
| GET `/api/avatar/registry` | Status of every clip |
| GET `/api/conversation/vocabulary` | Quick sign suggestions for the conversation view |
| GET `/api/record/plan`, POST `/api/record/sign`, GET `/api/record/takes` | Guided recording of sign takes (landmarks only) |
| GET `/api/review/mine`, POST `/api/review/submit` | Signer review of clips |
| POST `/api/translation/english-to-gloss`, `/api/translation/gloss-to-english` | Older word-by-word translation module, not used by the interface |

<<<PB>>>
#! APPENDIX B: PROJECT STRUCTURE

```
frontend/            Next.js application (interface, MediaPipe, 3D avatar)
  src/components/    panels, conversation view, avatar viewer
  src/lib/           landmarks, prediction socket, avatar player and retargeter
  public/            MediaPipe files, avatar models (git-ignored), 262 clips (git-ignored)
backend/
  app/               FastAPI routes, recognition, services, avatar plan
  nlp/               text to gloss, gloss to English, fingerspelling, scoring tools
  retarget/          builds animation clips from landmark samples (offline)
  training/          dataset tools, training, evaluation, segmentation tests
  models/            trained model, labels and threshold (git-ignored)
  config/            gloss dictionary
data/                INCLUDE features and recordings (git-ignored)
docs/                architecture, evaluation results, design documents, diagrams
paper/               conference paper sources and this report
```

<<<PB>>>
#! APPENDIX C: GLOSSARY

Table: Terms used in the report
| Term | Meaning |
|---|---|
| ISL | Indian Sign Language |
| Gloss | An upper-case word label for a sign, used as an intermediate representation between sign language and English |
| Landmark | A point on the body or hand found by MediaPipe (for example the wrist or a fingertip) |
| MediaPipe Holistic | A framework that finds pose, hand and face landmarks in video |
| 1D CNN | A convolutional network that moves filters along the time axis of a sequence |
| BiGRU | A bidirectional gated recurrent unit network |
| Transformer encoder | A network based on self-attention |
| Confidence | The largest probability that the model gives to a sign |
| UNRECOGNIZED | The answer for a sign whose confidence is below the threshold |
| Macro-F1 | The average over classes of the harmonic mean of precision and recall |
| Coverage | The share of samples that the system answers (confidence at or above the threshold) |
| Retargeting | Solving the pose of an avatar so that its hands follow the stored landmarks |
| Inverse kinematics | Finding joint angles that place a hand at a target position |
| VRM | A file format for 3D humanoid avatars |
| Non-manual marker | A facial or head signal that carries grammatical meaning, such as a question |
