# Literature Survey

## Survey Paper

Ten studies were reviewed for this project. They cover sign language recognition and translation with Transformers, ISL datasets, MediaPipe-based recognition, sign production with 3D avatars, and recent bidirectional ISL systems. The details of each paper are taken from the Phase-1 survey; the exact figures and publication venues should be checked against the original papers before final submission.

### Paper 1

**"Sign Language Transformers: Joint End-to-End Sign Language Recognition and Translation"**

- Authors: Necati Cihan Camgoz, Oscar Koller, Simon Hadfield and Richard Bowden.
- Year of publication: 2020.

This paper proposes a Transformer-based architecture for sign language recognition and translation. It combines recognition and translation in one sequence-learning framework and uses gloss as an intermediate representation between the signs and the spoken language. It shows that Transformer models can learn the temporal relationships between sign gestures.

Merits:

- Uses a Transformer architecture.
- Supports recognition and translation together.
- Uses gloss as an intermediate representation.
- Learns relationships between sign sequences.

Demerits:

- Requires enough training data and has high computational cost.
- Focuses on general sign language datasets and does not provide ISL translation.
- Does not generate output through a 3D avatar.

Results: the model reported a BLEU-4 score of 21.80 on the PHOENIX14T translation task, improving over the compared baseline.

### Paper 2

**"INCLUDE: A Large Scale Dataset for Indian Sign Language Recognition"**

- Authors: Advaith Sridhar, Rohith Gandhi Ganesan, Pratyush Kumar and Mitesh Khapra.
- Year of publication: 2020.

This paper introduces INCLUDE, a large ISL dataset for isolated sign recognition. It contains videos of ISL signs performed by several signers and supports the training and evaluation of recognition models. INCLUDE is the dataset on which the models of this project are trained.

Merits:

- Provides a large ISL dataset with many signs and several signers.
- Supports isolated sign recognition and model evaluation.

Demerits:

- Focuses on isolated signs; continuous sentence recognition remains hard.
- Does not provide bidirectional translation or a 3D avatar.
- Needs a larger vocabulary for everyday use.

Results: the dataset has more than 4,287 videos covering 263 ISL signs and is a foundation for ISL recognition research.

### Paper 3

**"ISL-CSLTR: Indian Sign Language Dataset for Continuous Sign Language Translation and Recognition"**

- Authors: R. Elakkiya and B. Natarajan.
- Year of publication: 2021.

This research introduces an ISL dataset for continuous sign language recognition and translation. It contains sign videos with sentence information and considers hand gestures and non-manual features such as eye, mouth and facial movement.

Merits:

- Supports continuous ISL research with sentence-level videos and sentence information.
- Considers different recording conditions.

Demerits:

- Has a limited number of signers and videos.
- Needs more data for larger vocabularies.
- Does not include an integrated 3D avatar.

Results: the dataset provides resources for continuous ISL translation research. In this project the dataset was used for one test of continuous signing (Chapter 6).

### Paper 4

**"Continuous 3D Multi-Channel Sign Language Production via Progressive Transformers and Mixture Density Networks"**

- Authors: Ben Saunders, Necati Cihan Camgoz and Richard Bowden.
- Year of publication: 2021.

This paper introduces a Transformer-based approach that generates continuous 3D sign language movements from spoken-language sentences with Progressive Transformers and Mixture Density Networks. It produces manual features and non-manual features such as facial expression and body movement.

Merits:

- Generates continuous 3D sign movements for variable-length sequences.
- Considers facial expressions and body movements.
- Includes a user evaluation.

Demerits:

- Needs complex training and large datasets.
- Does not focus on ISL, and naturalness of the animation needs improvement.

Results: the paper presents benchmark results on PHOENIX14T and evaluates the generated sequences through a user evaluation.

### Paper 5

**"An Integrated MediaPipe-Optimized GRU Model for Indian Sign Language Recognition"**

- Authors: Barathi Subramanian, Bekhzod Olimov, Shraddha M. Naik, Sangchul Kim, Kil-Houm Park and Jeonghong Kim.
- Year of publication: 2022.

This paper proposes a MediaPipe-optimized GRU model for recognizing ISL gestures. MediaPipe Holistic extracts hand, face and body-pose landmarks from webcam frames, and an optimized GRU network recognizes the movement. The approach reduces the dependence on raw image processing and shows the usefulness of landmark-based sequential modelling, which is the approach of this project.

Merits:

- Uses MediaPipe Holistic landmarks and a GRU for sequence learning.
- Supports webcam-based recognition and reduces dependence on raw image features.

Demerits:

- Depends on accurate landmark detection, and hand occlusion affects recognition.
- Needs enough training samples.
- Focuses on recognition and does not provide bidirectional translation.

Results: the study presents an integrated MediaPipe and GRU architecture for ISL recognition and demonstrates the usefulness of landmark-based sequential modelling.

### Paper 6

**"Optimized Multi-Modal Conformer-Based Framework for Continuous Sign Language Recognition"**

- Authors: Neena Aloysius, Geetha M. and Prema Nedungadi.
- Year of publication: 2025.

This paper introduces a framework for continuous sign language recognition with a Conformer architecture. It combines RGB video and heatmap information through several feature-extraction stages and processes the features with attention mechanisms to learn the temporal relationships between signs, aiming at better recognition with lower computational cost.

Merits:

- Optimized Conformer model that combines RGB and heatmap features.
- Attention-based processing that supports longer sign sequences.
- Focus on computational efficiency.

Demerits:

- Complex architecture with several feature-processing stages.
- Needs suitable training datasets and further real-world evaluation.
- Does not provide ISL avatar animation.

Results: [[add the exact recognition figures reported in the paper]].

### Paper 7

**"An Integrative Survey on Indian Sign Language Recognition and Translation"**

- Authors: Rina Damdoo and Praveen Kumar.
- Year of publication: 2025.

This paper reviews research on ISL recognition and translation. It discusses machine learning, deep learning and computer vision techniques, and it examines ISL datasets, sign dictionaries and translation approaches. It identifies the main challenges and research gaps.

Merits:

- Gives an overview of ISL research, techniques and datasets.
- Identifies research gaps.

Demerits:

- Does not introduce a working system or a new recognition model.
- Does not implement a 3D avatar and depends on previously published work.

Results: the survey highlights the need for improved ISL datasets, recognition methods and translation systems.

### Paper 8

**"Speech to Sign: A 3D Avatar Approach for Discrete Word-to-Indian Sign Language Translation"**

- Authors: Ushnish Sarkar, Pranab Singha Roy and Tapas Samanta.
- Year of publication: 2025.

This paper presents a 3D avatar approach that translates speech or text into ISL. It converts spoken input into sign movements of an animated humanoid and discusses speech recognition, sign representation and avatar animation.

Merits:

- Focuses on ISL and uses a 3D animated avatar.
- Supports speech-to-sign conversion and discusses accessibility requirements.

Demerits:

- Handles discrete words; continuous sentence generation needs development.
- Requires a sign animation dictionary, and natural facial expression is hard.

Results: the work describes a 3D avatar-based ISL translation pipeline and discusses its testing and evaluation approach.

### Paper 9

**"A Bidirectional Indian Sign Language Translation System Using Speech Recognition and 3D Avatar"**

- Authors: Mackenzie Rebelo and Vaishnavi Vasant Lotulkar.
- Year of publication: 2026.

This paper proposes a bidirectional ISL translation system that combines speech recognition, natural language processing, gesture recognition and 3D animation. It converts speech or text into ISL through a 3D avatar and recognizes signs to produce text or speech.

Merits:

- Supports bidirectional communication and combines speech and sign recognition.
- Uses NLP and a 3D avatar.

Demerits:

- Needs accurate speech recognition and depends on its sign vocabulary.
- Needs testing with different users; facial expression handling needs improvement.
- Continuous signing remains hard.

Results: the trained sign recognition model reached a test accuracy of 93.18 percent on the dataset collected for the system.

### Paper 10

**"Real-Time Sign Language Translation with 3D Avatar Interaction for Inclusive Communication"**

- Authors: M. Mehataj and P. Kanimozhi.
- Year of publication: 2026.

This paper proposes a real-time system that uses gesture recognition and 3D avatar animation. A CNN-based VGG-16 model recognizes signs and converts them into text and speech, and the reverse module converts spoken or written input into ISL through a 3D avatar with facial expressions and finger movements.

Merits:

- Supports two-way communication with CNN-based recognition.
- Includes a 3D avatar with finger movements and facial expressions.

Demerits:

- Needs accurate gesture detection and depends on its vocabulary.
- Needs evaluation with different users; animation quality affects understanding.
- Needs more language and grammar support.

Results: the paper presents a real-time prototype that combines gesture recognition and avatar interaction for sign-to-speech and speech-to-sign communication.

## Summary of the Survey

Table: Summary of the surveyed work
| No. | Study (year) | Main focus | Main limitation for this project |
|---|---|---|---|
| 1 | Camgoz et al. (2020) | Transformer recognition and translation with gloss | Not ISL, no avatar, high cost |
| 2 | Sridhar et al. (2020) | INCLUDE, isolated ISL dataset | Isolated signs only |
| 3 | Elakkiya and Natarajan (2021) | ISL-CSLTR, continuous ISL dataset | Few signers, no avatar |
| 4 | Saunders et al. (2021) | 3D sign production with Progressive Transformers | Not ISL, large data |
| 5 | Subramanian et al. (2022) | MediaPipe and GRU for ISL | Recognition only |
| 6 | Aloysius et al. (2025) | Conformer for continuous recognition | Complex, no avatar |
| 7 | Damdoo and Kumar (2025) | Survey of ISL recognition and translation | No working system |
| 8 | Sarkar et al. (2025) | Word to ISL with a 3D avatar | Discrete words only |
| 9 | Rebelo and Lotulkar (2026) | Bidirectional ISL with speech and avatar | Limited vocabulary and users |
| 10 | Mehataj and Kanimozhi (2026) | CNN recognition with avatar | Limited vocabulary and users |

## Research Gap

The survey shows that landmark-based recognition with MediaPipe and recurrent models is practical, that ISL datasets exist for isolated and continuous signing, and that avatar-based sign production is possible. It also shows the gaps that this project addresses.

- Most systems work in one direction, and the few bidirectional systems have a small vocabulary and little evaluation with different users.
- Few systems respect ISL grammar in the English to sign direction, and the grammar rules are rarely stated openly.
- Reported accuracy is usually the accuracy on the dataset test split; the loss when the model runs behind a browser and a webcam is rarely measured.
- Systems seldom report which signs they cannot recognize, and they rarely say which animations are missing.
- Continuous sentence recognition is hard and is often claimed without a test on data from another source.

SignBridge combines both directions in one browser application, measures the browser path against the offline test, reports confidence and UNRECOGNIZED, reports missing clips, and tests continuous signing on another corpus and reports the failure.
