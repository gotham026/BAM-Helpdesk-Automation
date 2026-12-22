namespace BamAi.Domain.Enums;

public enum ProcessingStatus
{
    NEW,
    DETECTED,
    PROCESSING,
    CLASSIFYING,
    CLASSIFIED,
    VALIDATING,
    WAITING_APPROVAL,
    AUTO_APPROVED,
    HUMAN_REVIEW,
    APPROVED,
    EXECUTING,
    VERIFYING,
    COMPLETED,
    FAILED,
    RETRY_PENDING,
    FAILED_PERMANENTLY,
    REJECTED
}

public enum TicketIntent
{
    UNKNOWN,
    PART_INSTALLATION,
    PART_REMOVAL,
    PART_REPLACEMENT,
    TRIP_UPDATE,
    TRIP_ASSIGNMENT,
    TRIP_CANCELLATION
}

public enum BamActionCode
{
    APPROVE_HELPDESK_TICKET,
    REJECT_HELPDESK_TICKET,
    INSTALL_PART,
    REMOVE_PART,
    REPLACE_PART,
    UPDATE_TRIP,
    ASSIGN_TRIP,
    CANCEL_TRIP,
    CLOSE_HELPDESK_TICKET
}

public enum AutomationSystemMode
{
    OFF,
    DRY_RUN,
    LIVE
}

public enum ActorType
{
    USER,
    AI,
    SYSTEM,
    WORKER,
    ADMIN
}
