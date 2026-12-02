# Introduction

## Overview

The project SignBridge: Bidirectional Indian Sign Language Translation System Using MediaPipe, Deep Sequence Models and 3D Avatar Animation develops a communication system that helps deaf and hearing individuals communicate with each other. Communication between them is often difficult because sign language interpreters are few and most people are not aware of Indian Sign Language (ISL). The system reduces this gap with an automated two-way translation platform that runs in an ordinary web browser.

SignBridge supports two directions of communication. In the first direction, the system captures the signs performed by a user through a standard webcam and converts them into readable English text. In the second direction, a hearing user types an English sentence, which is converted into ISL gloss and shown through a 3D animated avatar. Both directions are available in one application, so a deaf and a hearing person can interact on the same screen.

The sign recognition module uses MediaPipe Holistic to extract hand and body-pose landmarks from the video frames. The landmarks are processed and given to deep sequence models. A 1D convolutional network, a Bidirectional GRU and a Transformer Encoder were trained and compared; the best one is used live. The recognized signs are turned into a sequence of glosses and then into an English sentence. The system gives a confidence score for every recognized sign and reports a sign it cannot recognize reliably as UNRECOGNIZED.

The text-to-sign module converts the entered English sentence into ISL gloss with a rule-based grammar transformation. The gloss tokens are matched with a sign animation dictionary of animation clips, which a rigged 3D humanoid avatar performs with smooth transitions between consecutive signs. The main objective is an accessible, user-friendly and efficient communication aid that needs no special hardware such as sensor gloves or depth cameras. It can be useful in hospitals, educational institutions, banks, government offices and railway stations.

## Problem Statement

Communication plays an important role in everyday life, but deaf and hard-of-hearing individuals often face difficulties when communicating with people who do not understand ISL. The lack of awareness about sign language among the general public creates barriers in hospitals, educational institutions, banks, railway stations, government offices and workplaces. Interpreters can help, but they are not available for every interaction. An automated system is therefore required to support interaction without depending entirely on human interpreters.

Most existing sign language applications concentrate on recognizing hand gestures and converting them into text. They generally support only one direction and do not convert English text back into sign language. This makes the communication incomplete: a hearing person may understand the signs of a deaf user, but the deaf user does not receive a reply in a visual sign language. A complete solution has to support both sign-to-text and text-to-sign translation in a single application.

Another important problem is the difference between English grammar and ISL grammar. ISL follows its own word order and rules. Translating every English word into a sign produces grammatically incorrect and confusing output. Similarly, recognizing single signs without their sequence and context does not give meaningful English sentences. An effective system must therefore respect the linguistic structure of ISL.

Sign language recognition has further challenges. The meaning of a sign depends on hand shape, orientation, movement, body position and facial expression. Approaches that process raw video are affected by lighting, background, clothing, camera distance and the position of the user. A reliable approach extracts landmarks of the hands and body and analyses their movement over time. Finally, a practical system must be honest about its errors: a hearing user who reads a wrong sentence cannot tell that the recognizer was wrong, so the system must show when it is not sure.

## The Solution

SignBridge provides a two-way solution. The first module is sign-to-text translation. A standard webcam captures the signs of the user. MediaPipe Holistic runs in the browser and extracts hand and body-pose landmarks from each frame, so the system works on numbers instead of pixels and the video stays on the user's computer. The landmark sequence is normalized, resampled to a fixed length and classified by the deep model. The recognized glosses are accumulated and converted into a readable English sentence. A confidence score is shown for each sign, and a sign below the threshold is marked UNRECOGNIZED.

The second module is text-to-sign translation. The hearing user types an English sentence. The sentence is analysed with natural language processing (tokenization, part-of-speech tagging and dependency parsing) and converted into ISL gloss by rules about sentence order, removal of unnecessary words and the position of question words and time expressions. Each gloss token is looked up in the sign dictionary, and a 3D avatar performs the matching clip. If a gloss has no clip, the interface says so and skips it.

Both modules are integrated into one interface that shows the live camera with an optional landmark overlay, the recognized signs with confidence, the English sentence, the gloss sequence, and an avatar panel with play, pause, replay, speed control and a progress bar. The system architecture includes:

- **Video capture and landmark extraction module:** a standard webcam and MediaPipe Holistic in the browser.
- **Sign recognition module:** normalization, sequence preparation, a deep sequence classifier, a confidence threshold and a sign segmenter.
- **Gloss to English module:** rules that turn recognized glosses into an English sentence.
- **Text-to-gloss module:** spaCy and rules that turn English into ISL gloss with markers for questions and negation.
- **3D avatar animation module:** clip lookup, a run-time retargeter, smoothing and crossfades on a rigged humanoid.
- **Integration module:** one interface for both directions, with the honesty rules of the project (no invented results, missing clips reported).

## Objectives

- To develop a bidirectional ISL translation system that converts signs into English text and English text into sign language.
- To capture signs with a standard webcam and extract hand and body landmarks with MediaPipe Holistic, keeping the video on the user's machine.
- To recognize ISL signs with deep sequence models (1D CNN, Bidirectional GRU and Transformer Encoder), to compare them on the same data and to deploy the best one.
- To report a confidence for every prediction and to identify unrecognized signs instead of producing wrong words.
- To convert English sentences into ISL gloss with grammar rules and to convert recognized glosses back into English sentences.
- To show the translated signs through a 3D animated avatar with smooth transitions and to report glosses that have no clip.
- To measure and report the performance honestly, including what does not work.

## Project Scope

The scope of SignBridge is a bidirectional ISL and English translation platform for deaf and hearing individuals. It supports signs in front of a webcam, English text input, English text output, and a 3D avatar for the reverse direction. MediaPipe Holistic extracts the landmarks; deep sequence models recognize the signs; rules convert between gloss and English; and an avatar plays animation clips. The main purpose is to reduce communication barriers without depending completely on human interpreters.

The recognizer supports **262 signs** of the INCLUDE dataset (greetings, family, jobs, places, colours, transport, time, adjectives and more). The sign dictionary has **313 entries**, of which 262 have an animation clip. The Phase-1 plan estimated 50 to 100 signs; the implemented system is larger because the complete INCLUDE dataset was processed. The system works with a standard webcam, runs on a normal computer with a modern browser, and needs no sensor gloves or depth cameras. It is a research prototype and not a certified interpreting service.

## Existing System

Existing sign language systems mainly recognize hand gestures and convert them into text or speech. Some use image processing and machine learning to identify alphabets, numbers and basic signs. CNN-based models are common for gesture recognition, but most systems support a small number of isolated gestures. Some approaches use sensor gloves and motion-capture devices; these need extra hardware, cost more and are difficult to use in everyday situations.

Camera-based systems work on raw images and are affected by lighting, background and distance. Most do not consider the grammar of ISL, and most support only one direction, with little or no support for converting English into sign language. Reports of high accuracy on a dataset test split usually do not show what happens when the model is used behind a webcam, and they rarely report the signs that the system cannot recognize. An improved system is required that gives bidirectional translation, respects ISL grammar, shows an avatar and reports its limits.

## Proposed System

The proposed system overcomes these limitations with a single browser application for both directions. A deaf user performs ISL signs in front of a webcam; the signs become English text. A hearing user types an English sentence; it becomes ISL gloss and is performed by a 3D avatar. The purpose is an accessible, affordable and user-friendly everyday communication aid.

The sign-to-text module captures live video and processes it frame by frame. MediaPipe Holistic extracts hand and body-pose landmarks that describe hand shape, finger position, orientation and body posture. The landmarks of a sign form a sequence that is normalized to the shoulders and resampled to 32 frames. The deep models learn the movement patterns: the BiGRU reads the sequence forward and backward, the Transformer uses self-attention to relate all frames to each other, and the 1D CNN applies convolutions over time. The best model gives a probability for each sign and a confidence; signs with low confidence are reported as unrecognized.

After recognition the signs become a gloss sequence, an intermediate representation between sign language and English. A rule-based step produces a readable sentence. For example, the gloss sequence YESTERDAY I MARKET GO becomes "I went to the market yesterday." The text-to-sign module analyses a typed sentence with tokenization, part-of-speech tagging and dependency parsing, and converts it to ISL gloss by rules such as time signs first, subject-object-verb order and removal of articles and auxiliary words. Each gloss is mapped to an animation clip. The avatar plays the clips on a rigged humanoid, solving the arm and finger pose from the stored landmarks of each clip, and blends consecutive signs smoothly. Words without a clip are reported.

The interface shows the live webcam picture with an optional landmark overlay, the recognized signs with their confidence, the English sentence and the gloss sequence, and a separate avatar section with playback controls. The conversation view shows every message as a pair of bubbles, labelled "You" and "System (Gloss)", in both directions.

## Organization of Project Report

1. **Title page, certificate, declaration, acknowledgement:** project title, institution, guide.
2. **Abstract:** a short summary of the objectives, methods, results and limits.
3. **Table of contents, list of figures, list of tables.**
4. **Chapter 1, Introduction:** overview, problem statement, solution, objectives, scope, existing and proposed systems.
5. **Chapter 2, Literature Survey:** ten studies on ISL recognition, translation, datasets and avatars, with their merits and demerits, and the research gap.
6. **Chapter 3, Software Requirements Specification:** functional, non-functional and system requirements.
7. **Chapter 4, System Analysis and Design:** analysis, high level design (architecture) and low level design (use case, sequence and activity diagrams, data and interface design).
8. **Chapter 5, Implementation:** methodology, control flow, algorithms, training and prediction, tools, user interface, advantages and disadvantages.
9. **Chapter 6, Testing and Results:** test strategy, experiments, tables of results, discussion and the differences from the Phase-1 plan.
10. **Chapter 7, Conclusion and Future Enhancement:** conclusion, limitations, future work and outcomes achieved.
11. **References and appendices.**
