from datetime import date


def week_label(week: date) -> str:
    """'Nov 2', as in the seed's Issue titles ("New deals closed, week of Nov 2")."""
    return f"{week:%b} {week.day}"
