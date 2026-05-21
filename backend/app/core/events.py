from typing import Callable, Dict, List, Any
import asyncio
import logging

logger = logging.getLogger(__name__)

class EventDispatcher:
    def __init__(self):
        self._listeners: Dict[str, List[Callable]] = {}

    def subscribe(self, event_type: str, listener: Callable):
        if event_type not in self._listeners:
            self._listeners[event_type] = []
        self._listeners[event_type].append(listener)

    async def dispatch(self, event_type: str, data: Any):
        logger.info(f"Dispatching event: {event_type}")
        if event_type in self._listeners:
            tasks = [asyncio.create_task(listener(data)) for listener in self._listeners[event_type]]
            await asyncio.gather(*tasks, return_exceptions=True)

event_dispatcher = EventDispatcher()

# Event Types
EVENT_CANDIDATE_UPLOADED = "candidate_uploaded"
EVENT_JOB_CREATED = "job_created"
EVENT_CANDIDATE_SHORTLISTED = "candidate_shortlisted"
EVENT_OFFER_GENERATED = "offer_generated"
EVENT_ONBOARDING_STARTED = "onboarding_started"
EVENT_RECRUITER_ACTION = "recruiter_action"
