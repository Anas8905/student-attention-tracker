const ICE_SERVERS = [{ urls: "stun:stun.l.google.com:19302" }];

export function createPeerConnection(onTrack, onIceCandidate) {
  const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

  // Queue ICE candidates until remote description is set
  pc._candidateQueue = [];

  pc.ontrack = (event) => {
    if (event.streams && event.streams[0]) {
      onTrack(event.streams[0]);
    } else {
      const stream = new MediaStream();
      stream.addTrack(event.track);
      onTrack(stream);
    }
  };

  pc.onicecandidate = (event) => {
    if (event.candidate) {
      onIceCandidate({
        candidate: event.candidate.candidate,
        sdpMid: event.candidate.sdpMid,
        sdpMLineIndex: event.candidate.sdpMLineIndex,
      });
    }
  };

  return pc;
}

export async function getLocalStream() {
  return navigator.mediaDevices.getUserMedia({
    video: true,
    audio: true,
  });
}

export async function createOffer(pc) {
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  return { sdp: offer.sdp, type: offer.type };
}

export async function handleOffer(pc, offer) {
  await pc.setRemoteDescription(
    new RTCSessionDescription({ sdp: offer.sdp, type: offer.type })
  );
  await flushCandidateQueue(pc);
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  return { sdp: answer.sdp, type: answer.type };
}

export async function handleAnswer(pc, answer) {
  if (pc.signalingState !== "have-local-offer") {
    console.warn("Ignoring answer — state is", pc.signalingState);
    return;
  }
  await pc.setRemoteDescription(
    new RTCSessionDescription({ sdp: answer.sdp, type: answer.type })
  );
  await flushCandidateQueue(pc);
}

export async function addIceCandidate(pc, candidate) {
  if (!pc.remoteDescription || !pc.remoteDescription.type) {
    pc._candidateQueue = pc._candidateQueue || [];
    pc._candidateQueue.push(candidate);
    return;
  }
  try {
    await pc.addIceCandidate(new RTCIceCandidate(candidate));
  } catch (err) {
    console.warn("Failed to add ICE candidate:", err);
  }
}

async function flushCandidateQueue(pc) {
  const queue = pc._candidateQueue || [];
  pc._candidateQueue = [];
  for (const c of queue) {
    try {
      await pc.addIceCandidate(new RTCIceCandidate(c));
    } catch (err) {
      console.warn("Failed to flush ICE candidate:", err);
    }
  }
}
