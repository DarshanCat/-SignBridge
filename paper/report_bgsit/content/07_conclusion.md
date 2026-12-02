# Conclusion and Future Enhancement

## Conclusion

SignBridge is a working bidirectional ISL and English communication system for the web. It combines computer vision (MediaPipe Holistic landmarks), deep sequence models (a 1D CNN, a BiGRU and a Transformer, of which the CNN is deployed), natural language processing (spaCy and grammar rules) and 3D avatar animation in one browser application that needs only a standard webcam. Landmarks are extracted in the browser, so the video of the user never leaves the computer.

The sign-to-text module recognizes 262 isolated ISL signs, reports a confidence for every sign, rejects signs below a validated threshold of 0.7 as UNRECOGNIZED, and builds an English sentence from signs that are separated by pauses. At the live threshold the model answers 86.8 percent of the test samples, and 95.5 percent of the answers are correct. The text-to-sign module converts typed English into ISL gloss with grammar rules and shows it through a 3D avatar whose pose is solved at run time from stored landmarks, with joint limits, smoothing and smooth transitions between signs. Missing clips are reported and never replaced by a guess.

The project also measured what limits it. Accuracy in the browser is close to the offline accuracy for a 16:9 camera and lower for a 4:3 camera; a lower frame rate costs accuracy; the segmenter cannot separate signs signed back to back; and continuous sentence videos of another corpus were not recognized (0 of 334 signs). These results are on the authors' predefined split of INCLUDE, and signer independence is not verified. By integrating computer vision, deep sequence models, linguistic transformation and 3D avatar animation, the system takes a practical step towards reducing communication barriers in hospitals, educational institutions, banks and public offices, and it states clearly where it cannot yet be relied upon.

## Limitations

- Recognition is isolated sign by sign with pauses; it is not continuous sentence recognition.
- The vocabulary is 262 signs; signs outside it may be answered with a wrong class.
- All results are on the authors' predefined split without signer identifiers, so accuracies are probably optimistic for unseen signers.
- No ISL signer has reviewed the 262 clips or the gloss rules; the clips are automatic retargets of one dataset sample each and the rules are assumptions.
- 51 glosses (the grammar words such as WHAT, WHERE and GO, and SECOND-NUMBER) and all 26 fingerspelling letters have no clip, so many sentences cannot be signed completely.
- The avatar face is neutral with blinking, so facial grammatical markers are not shown.
- Accuracy with real webcam takes of real users was not measured; the browser test uses dataset videos passed through the browser.
- The project has no Deaf co-author or reviewer. It is a prototype and must not be used where an error could harm a person.

## Future Enhancement

1. **Signer review.** Ask fluent ISL signers to review the clips and the gloss rules, and correct them.
2. **Fingerspelling and the missing signs.** Record and review the 26 letter clips and the 51 missing glosses, so that unknown words and common grammar words can be signed.
3. **Real webcam study.** Record signs from several signers (the guided recorder already exists), train and evaluate with signers kept apart for validation and test, and measure the accuracy with real users.
4. **Self-training module.** A human-gated retraining pipeline that collects reviewed new samples, retrains by itself, compares the candidate with the deployed model on signers it never saw and promotes it only if it passes, with versioning and rollback. The design is complete on paper and is not implemented; it does not change the deployed model while people use it.
5. **Stylized avatar.** Replace the realistic avatar with a friendlier stylized character; the retargeter works for any VRM humanoid with three joints per finger.
6. **Continuous sentence recognition.** Collect sentence-level ISL data and train a model for continuous signing, with the segmenter as a baseline to beat.
7. **Facial expressions.** Record non-manual markers with reviewed data and animate them, instead of the neutral face.
8. **Larger vocabulary and speech.** Add more signs and speech input for the hearing user.
9. **Mobile application and deployment.** Package the application for phones and for a public deployment after the licence questions of the dataset and the avatar are settled.

## Outcomes Achieved

Table: Expected outcomes of Phase 1 and the outcomes achieved
| Expected outcome (Phase 1) | Outcome achieved |
|---|---|
| Bidirectional translation between ISL and English in one application | Achieved for isolated signs and typed sentences; continuous sentences are not supported |
| Real-time sign recognition from a webcam with MediaPipe Holistic and deep models | Achieved: 262 signs, 1D CNN deployed, BiGRU and Transformer compared |
| Confidence and identification of unrecognized signs | Achieved: confidence for every sign, threshold 0.7, UNRECOGNIZED answer |
| Grammar-based conversion of English into ISL gloss | Achieved with assumed rules that are not signer validated |
| Signs performed by a 3D avatar with smooth movements and facial expressions | Achieved for hand and arm movements with smooth transitions; the face is neutral with blinking |
| Improved accessibility in public places | Prototype demonstrated; real-world evaluation with users is future work |
