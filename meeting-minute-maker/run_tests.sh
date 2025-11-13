# Meeting Minute Maker - cURL Test Harness
#
# Prerequisites:
# 1. Run the FastAPI starter: `uvicorn main:app --reload --port 5000`
# 2. Create a dummy audio file: `echo "dummy audio" > test.mp3`
# 3. Set the base URL.
#
# Note: Replace `:meeting_id` with an actual ID from the upload response.

BASE_URL="http://localhost:5000"

# 1. Upload and Process Audio
# This returns a meeting_id and a mock summary.
echo "--- 1. Uploading and processing audio ---"
UPLOAD_RESPONSE=$(curl -s -X POST -F "file=@test.mp3" $BASE_URL/api/process)
echo $UPLOAD_RESPONSE | jq .
MEETING_ID=$(echo $UPLOAD_RESPONSE | jq -r .meeting_id)
echo "Extracted Meeting ID: $MEETING_ID"
echo ""

# 2. List all meetings
echo "--- 2. Listing all meetings ---"
curl -s -X GET $BASE_URL/api/meetings | jq .
echo ""

# 3. Get a specific meeting by ID
echo "--- 3. Getting meeting $MEETING_ID ---"
if [ -z "$MEETING_ID" ]; then
    echo "Skipping... no meeting ID."
else
    curl -s -X GET $BASE_URL/api/meetings/$MEETING_ID | jq .
fi
echo ""

# 4. Ask a question about the meeting (RAG)
echo "--- 4. Asking a question about meeting $MEETING_ID ---"
if [ -z "$MEETING_ID" ]; then
    echo "Skipping... no meeting ID."
else
    curl -s -X POST -H "Content-Type: application/json" \
    -d '{"question": "What was decided about the budget?"}' \
    $BASE_URL/api/meetings/$MEETING_ID/ask | jq .
fi
echo ""

# 5. Get user profile
echo "--- 5. Getting user profile ---"
curl -s -X GET $BASE_URL/api/users/me | jq .
echo ""
