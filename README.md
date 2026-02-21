Here is a **clean, professional GitHub README** for your project.

You can **copy-paste directly** into `README.md`.

---

# 🎧 NaturalReader-Lector

<p align="center">
  <img src="images/image.png" width="900"/>
</p>

**NaturalReader-Lector** is a modern **AI-powered document reader** that combines a powerful document viewer with **local Text-to-Speech (TTS)**.

It supports reading documents **visually + audibly** with synchronized highlighting — turning any document into an interactive audiobook experience.

---

## ✨ Features

✅ Supports multiple document formats

* PDF
* DOCX
* TXT
* Markdown (MD)

✅ Built-in Document Viewer

* Clean reading interface
* Page navigation
* Scroll or jump anywhere

✅ Contents Navigation

* Table of contents mapped to page numbers
* Fast chapter navigation (like professional PDF readers)

✅ Natural Reader Mode

* Opens a dedicated **TTS control panel**
* Playback controls
* Speed adjustment
* Voice selection

✅ Smart Highlighted Reading ⭐

* Text is highlighted **while being spoken**
* Jump to any paragraph → TTS continues from there
* Seamless reading synchronization

✅ Fully Local TTS Support

* No cloud dependency
* Privacy friendly
* Works with local AI voice models

---


## 🚀 Running NaturalReader-Lector

Clone repository:

```bash
git clone https://github.com/yourusername/NaturalReader-Lector.git
cd NaturalReader-Lector
```

Install dependencies:

```bash
npm install
```

Run:

```bash
npm run dev
```

Open:

```
http://localhost:3000
```
---

### Natural Reader + Highlighted Playback

<p align="center">
  <img src="images/image2.png" width="900"/>
</p>

---


## 🔊 Setting Up Text-to-Speech (Kokoro TTS)

NaturalReader-Lector uses **local TTS APIs**.

Currently tested with:

👉 **Kokoro FastAPI TTS**

A Dockerized FastAPI wrapper for the Kokoro-82M speech model supporting CPU and NVIDIA GPU acceleration. ([GitHub][1])

---

### ✅ Step 1 — Install Docker

Install Docker:

```bash
sudo apt install docker.io
```

or download from:

[https://docs.docker.com/get-docker/](https://docs.docker.com/get-docker/)

---

### ✅ Step 2 — Pull Kokoro TTS Docker Image

GPU version:

```bash
docker pull ghcr.io/remsky/kokoro-fastapi-gpu:v0.2.4
```

Run container:

```bash
docker run --gpus all -p 8880:8880 \
ghcr.io/remsky/kokoro-fastapi-gpu:v0.2.4
```

CPU version:

```bash
docker run -p 8880:8880 \
ghcr.io/remsky/kokoro-fastapi-cpu:latest
```

The container exposes an **OpenAI-compatible speech API** at:

```
http://localhost:8880
```

Kokoro FastAPI provides a lightweight local speech server with multi-language synthesis and GPU acceleration support. ([AishaReNet][2])

---

### ✅ Step 3 — Connect NaturalReader-Lector

Inside the website:

```
TTS Endpoint:
http://localhost:8880
```

Click **Connect** → Start Reading.

---

## 🧩 Using Other Local Models

NaturalReader-Lector is **TTS-agnostic**.

You can plug in:

* Kokoro
* Piper
* Coqui TTS
* OpenAI-compatible speech APIs
* Custom local speech servers

As long as an API endpoint exists → it works.

---
