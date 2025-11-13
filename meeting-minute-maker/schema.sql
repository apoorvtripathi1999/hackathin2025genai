-- Meeting Minute Maker - PostgreSQL DDL
-- This schema is based on the data model from the design document.

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255),
    oauth_provider VARCHAR(50),
    stripe_customer_id VARCHAR(255) UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Meetings table
CREATE TABLE meetings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255),
    start_time TIMESTAMPTZ,
    end_time TIMESTAMPTZ,
    participants JSONB,
    audio_s3_path VARCHAR(1024),
    transcript_s3_path VARCHAR(1024),
    status VARCHAR(50) NOT NULL DEFAULT 'processing', -- e.g., processing, done, failed
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Meeting Summaries table
CREATE TABLE meeting_summaries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    sections JSONB NOT NULL, -- Stores topics, decisions, etc.
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tasks table (extracted from summaries for easy querying)
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    owner VARCHAR(255), -- email or user id
    due_date DATE,
    status VARCHAR(50) NOT NULL DEFAULT 'pending', -- e.g., pending, completed
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Embeddings metadata table
-- Note: Vectors themselves are stored in a Vector DB like Pinecone or Qdrant.
-- This table holds pointers or metadata.
CREATE TABLE embeddings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,
    vector_db_id VARCHAR(255), -- ID from the external vector database
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(meeting_id, chunk_index)
);

-- Audit Logs table
CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    action VARCHAR(255) NOT NULL,
    user_id UUID REFERENCES users(id),
    metadata JSONB,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_meetings_user_id ON meetings(user_id);
CREATE INDEX idx_meetings_start_time ON meetings(start_time);
CREATE INDEX idx_summaries_meeting_id ON meeting_summaries(meeting_id);
CREATE INDEX idx_tasks_meeting_id ON tasks(meeting_id);
CREATE INDEX idx_tasks_owner ON tasks(owner);
CREATE INDEX idx_embeddings_meeting_id ON embeddings(meeting_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
