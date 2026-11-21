from dataclasses import dataclass

from app import models


@dataclass(frozen=True)
class TeamAccess:
    """Proof that `user` passed the team check. Built only by app.dependencies.access.

    Every service function that touches team data takes one and filters by its team_id.
    """

    user: models.User
    team: models.Team

    @property
    def team_id(self) -> str:
        return self.team.id
