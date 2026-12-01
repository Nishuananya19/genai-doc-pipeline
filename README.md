# GenAI Document Classification & RAG Q&A Pipeline

An end-to-end full-stack AI application that automatically classifies uploaded PDF documents and enables grounded semantic Question & Answering using Retrieval-Augmented Generation (RAG).

## Tech Stack
- **Frontend:** Next.js, TypeScript, Tailwind CSS
- **Backend:** Python, FastAPI
- **AI & Vector Search:** LangChain, Google Gemini API (`gemini-3.5-flash-lite` with fallback), `gemini-embedding-001`, ChromaDB

## How It Works
1. **PDF Ingestion & Classification:** Extracts text via `PyPDFLoader` and classifies the document type via an LLM prompt.
2. **Chunking & Embeddings:** Splits text into 500-character overlapping chunks (`chunk_overlap=50`) and stores dense vector embeddings in ChromaDB.
3. **Grounded RAG Q&A:** Performs cosine similarity search (`k=3`) to retrieve relevant document chunks and generates citation-backed answers.

## Local Setup
1. **Backend:** `cd backend` -> create `.env` with `GOOGLE_API_KEY=your_key` -> `pip install -r requirements.txt` -> `uvicorn main:app --reload`
2. **Frontend:** `cd frontend` -> `npm install` -> `npm run dev`
