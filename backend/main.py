import os
import shutil
from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_google_genai import GoogleGenerativeAIEmbeddings, ChatGoogleGenerativeAI
from langchain_community.vectorstores import Chroma

load_dotenv()


app = FastAPI(title="GenAI Document Classification & RAG Pipeline")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

CHROMA_DIR = "./chroma_db"
embeddings = GoogleGenerativeAIEmbeddings(model="models/gemini-embedding-001")

primary_llm = ChatGoogleGenerativeAI(model="gemini-3.5-flash-lite", temperature=0.1)
fallback_llm = ChatGoogleGenerativeAI(model="gemini-3.1-flash-lite", temperature=0.1)
llm = primary_llm.with_fallbacks([fallback_llm])


class QuestionRequest(BaseModel):
    question: str


def extract_text(content) -> str:
    """Safely convert Gemini string or structured block list into plain text."""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(
            block.get("text", "") if isinstance(block, dict) else str(block)
            for block in content
        )
    return str(content)


@app.post("/upload")
async def upload_and_classify_pdf(file: UploadFile = File(...)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    temp_path = f"temp_{file.filename}"
    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        loader = PyPDFLoader(temp_path)
        pages = loader.load()
        full_text = "\n".join([p.page_content for p in pages])

        classification_prompt = (
            "Classify the following document into ONE category: "
            "[Tax Document, Invoice, Resume, Legal Contract, Technical Report, Other]. "
            "Respond with ONLY the category name and a 1-sentence reason.\n\n"
            f"Document excerpt:\n{full_text[:1500]}"
        )
        classification_result = extract_text(llm.invoke(classification_prompt).content)

        splitter = RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=50)
        chunks = splitter.split_documents(pages)

        Chroma.from_documents(
            documents=chunks,
            embedding=embeddings,
            persist_directory=CHROMA_DIR
        )

        return {
            "filename": file.filename,
            "total_pages": len(pages),
            "total_chunks": len(chunks),
            "classification": classification_result,
        }
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


@app.post("/ask")
async def ask_document(req: QuestionRequest):
    vector_db = Chroma(persist_directory=CHROMA_DIR, embedding_function=embeddings)
    docs = vector_db.similarity_search(req.question, k=3)
    context = "\n\n".join(
        [f"[Page {d.metadata.get('page', 0) + 1}]: {d.page_content}" for d in docs]
    )

    rag_prompt = (
        "You are a precise document assistant. Answer the user's question using ONLY "
        "the context below. If the answer is not in the context, say 'Not found in document.'\n\n"
        f"Context:\n{context}\n\n"
        f"Question: {req.question}"
    )
    answer = extract_text(llm.invoke(rag_prompt).content)

    return {
        "answer": answer,
        "sources": [
            {"page": d.metadata.get("page", 0) + 1, "snippet": d.page_content[:150] + "..."}
            for d in docs
        ]
    }
