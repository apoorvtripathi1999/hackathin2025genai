import {
    MeetingMetadata,
    MeetingSummary,
    PresignedUploadRequest,
    PresignedUploadResponse,
    CreateMeetingRequest,
    QueryRequest,
    QueryResponse,
    User,
    ErrorResponse
} from './models';

export class ApiClient {
    private baseUrl: string;
    private tokenProvider: () => Promise<string>;

    constructor(baseUrl: string, tokenProvider: () => Promise<string>) {
        this.baseUrl = baseUrl;
        this.tokenProvider = tokenProvider;
    }

    private async request<T>(path: string, options: RequestInit): Promise<T> {
        const token = await this.tokenProvider();
        const headers = new Headers(options.headers || {});
        headers.set('Authorization', `Bearer ${token}`);
        if (!headers.has('Content-Type') && options.body) {
            headers.set('Content-Type', 'application/json');
        }

        const response = await fetch(`${this.baseUrl}${path}`, {
            ...options,
            headers,
        });

        if (!response.ok) {
            const errorData: ErrorResponse = await response.json();
            throw new Error(errorData.error || 'API request failed');
        }
        return response.json() as Promise<T>;
    }

    async getPresignedUploadUrl(req: PresignedUploadRequest): Promise<PresignedUploadResponse> {
        return this.request<PresignedUploadResponse>('/api/upload-signed-url', {
            method: 'POST',
            body: JSON.stringify(req),
        });
    }

    async createMeeting(req: CreateMeetingRequest): Promise<MeetingMetadata> {
        return this.request<MeetingMetadata>('/api/meetings', {
            method: 'POST',
            body: JSON.stringify(req),
        });
    }

    async listMeetings(params?: { date_from?: string; date_to?: string; search?: string }): Promise<MeetingMetadata[]> {
        const query = new URLSearchParams(params as any).toString();
        return this.request<MeetingMetadata[]>(`/api/meetings?${query}`, {
            method: 'GET',
        });
    }

    async getMeeting(meetingId: string): Promise<{ meeting: MeetingMetadata; summary: MeetingSummary }> {
        return this.request<{ meeting: MeetingMetadata; summary: MeetingSummary }>(`/api/meetings/${meetingId}`, {
            method: 'GET',
        });
    }

    async askQuestion(meetingId: string, req: QueryRequest): Promise<QueryResponse> {
        return this.request<QueryResponse>(`/api/meetings/${meetingId}/ask`, {
            method: 'POST',
            body: JSON.stringify(req),
        });
    }

    async getCurrentUser(): Promise<User> {
        return this.request<User>('/api/users/me', {
            method: 'GET',
        });
    }
}
